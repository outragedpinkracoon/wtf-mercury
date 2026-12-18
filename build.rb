# frozen_string_literal: true

require 'json'
require 'tempfile'

Dir.chdir(__dir__)

def inline_json(value)
  JSON.generate(value).gsub('<') { '\u003c' }
end

towns = JSON.parse(File.read('data/uk-towns.json'))
readings = JSON.parse(File.read('data/interpretations.json'))
timeline = JSON.parse(File.read('data/timeline.json'))
natal = JSON.parse(File.read('data/natal.json'))
planets = %w[Mercury Venus Mars Jupiter Saturn Uranus Neptune Pluto]
areas = ['Identity & self-expression', 'Money', 'Communication', 'Home & security', 'Creativity',
         'Workload', 'Relationships', 'Shared money', 'Travel', 'Career', 'Friendships', 'Rest']

areas.product(planets).each do |area, planet|
  label = readings.dig(area, planet, 'label')
  %w[good bad mixed].each do |tone|
    text = timeline.dig(area, label, tone)
    abort "Missing #{tone} explanation for #{area} / #{label}" unless text.is_a?(String) && !text.strip.empty?
  end
  %w[label opening followUp good bad review direct].each do |field|
    line = readings.dig(area, planet, field)
    abort "Missing #{field} for #{area} / #{planet}" unless line.is_a?(String) && !line.strip.empty?
  end
end

(%w[Sun Moon] + planets).product(%w[good bad mixed laterGood laterBad laterMixed]).each do |body, field|
  text = natal.dig(body, field)
  abort "Missing #{field} for natal #{body}" unless text.is_a?(String) && !text.strip.empty?
end

abort 'Invalid UK town data' unless towns.any? && towns.all? do |name, lat, lon|
  name.is_a?(String) && lat.is_a?(Numeric) && lon.is_a?(Numeric)
end

scripts = [
  File.read('vendor/astronomy-engine.js'),
  "const readings = #{inline_json(readings)};\nconst timelineMeanings = #{inline_json(timeline)};\nconst natalThemes = #{inline_json(natal)};\nconst areas = #{inline_json(areas)};\nconst planets = #{inline_json(planets)};",
  File.read('js/calculations.js'),
  File.read('js/transits.js'),
  File.read('js/app.js'),
  File.read('js/gantt.js'),
  File.read('js/timeline.js')
]

html = File.read('template.html')
{
  'styles' => "<style>\n#{File.read('css/style.css')}</style>",
  'towns' => %(<script type="application/json" id="ukTowns">#{inline_json(towns)}</script>),
  'scripts' => scripts.map { |js| "<script>\n#{js}\n</script>" }.join("\n")
}.each do |slot, content|
  abort "Missing template slot #{slot}" unless html.sub!("<!-- #{slot} -->") { content }
end

# Replace only after the full page has been assembled successfully.
Tempfile.create(['.build-', '.html'], '.') do |file|
  file.write(html)
  file.chmod(0o644)
  file.close
  File.rename(file.path, 'index.html')
end
puts "Built index.html (#{towns.size} towns, #{areas.size * planets.size} reading pairs)"

# Local files cannot reliably fetch JSON. Supply the same page elements and
# data to tests.html, which loads the actual JS sources directly.
markup = html.split('<body>', 2).last.split('<script>', 2).first
File.write('test/fixture.js', <<~JS)
  document.getElementById('fixture').innerHTML = #{inline_json(markup)};
  #{scripts[1]}
JS
puts 'Built test/fixture.js for tests.html'
