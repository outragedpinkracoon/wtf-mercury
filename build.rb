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
subtopics = {}
planets = %w[Mercury Venus Mars Jupiter Saturn Uranus Neptune Pluto]
areas = ['Identity & self-expression', 'Money', 'Communication', 'Home & security', 'Creativity',
         'Workload', 'Relationships', 'Shared money', 'Travel', 'Career', 'Friendships', 'Rest']

areas.product(planets).each do |area, planet|
  label = readings.dig(area, planet, 'label')
  abort "Missing label for #{area} / #{planet}" unless label.is_a?(String) && !label.strip.empty?
  subtopics[area] ||= {}
  subtopics[area][planet] = label
  %w[good bad mixed].each do |tone|
    text = timeline.dig(area, label, tone)
    abort "Missing #{tone} explanation for #{area} / #{label}" unless text.is_a?(String) && !text.strip.empty?
  end
end

abort 'Invalid UK town data' unless towns.any? && towns.all? do |name, lat, lon|
  name.is_a?(String) && lat.is_a?(Numeric) && lon.is_a?(Numeric)
end

scripts = [
  File.read('vendor/astronomy-engine.js'),
  "const subtopics = #{inline_json(subtopics)};\nconst timelineMeanings = #{inline_json(timeline)};\nconst areas = #{inline_json(areas)};\nconst planets = #{inline_json(planets)};",
  File.read('js/calculations.js'),
  File.read('js/transits.js'),
  File.read('js/mercury.js'),
  File.read('js/app.js'),
  File.read('js/remember.js'),
  File.read('js/endings.js'),
  File.read('js/why.js'),
  File.read('js/wheel.js'),
  File.read('js/timeline.js'),
  File.read('js/start.js')
]

# Fonts travel inside the page so it stays a single offline file.
css = File.read('css/style.css').gsub(%r{url\(\.\./(fonts/[\w-]+\.woff2)\)}) do
  "url(data:font/woff2;base64,#{[File.binread(Regexp.last_match(1))].pack('m0')})"
end

# Only the published build counts visits, so local copies and tests never do.
counter = if ENV['COUNT_VISITS'] == '1'
            '<iframe src="count.html" sandbox referrerpolicy="no-referrer" title="Visit counter" aria-hidden="true" ' \
              'tabindex="-1" width="1" height="1" style="position:absolute;border:0;opacity:0;pointer-events:none"></iframe>'
          else
            ''
          end

html = File.read('template.html')
{
  'styles' => "<style>\n#{css}</style>",
  'counter' => counter,
  'towns' => %(<script type="application/json" id="ukTowns">#{inline_json(towns)}</script>),
  'scripts' => scripts.map { |js| "<script>\n#{js}\n</script>" }.join("\n")
}.each do |slot, content|
  abort "Missing template slot #{slot}" unless html.sub!("<!-- #{slot} -->") { content }
end

# Replace only after the full page has been assembled successfully.
def write_page(path, content)
  Tempfile.create(['.build-', '.html'], '.') do |file|
    file.write(content)
    file.chmod(0o644)
    file.close
    File.rename(file.path, path)
  end
end
write_page('index.html', html)
%w[privacy terms].each do |name|
  page = File.read("#{name}-template.html")
  abort "Missing styles slot in #{name} page" unless page.sub!('<!-- styles -->') { "<style>\n#{css}</style>" }
  write_page("#{name}.html", page)
end
puts "Built index.html, privacy.html and terms.html (#{towns.size} towns, #{areas.size * planets.size} reading pairs)"

# Local test mode: the same page with birth details already filled in.
# Real details go in data/local.json. Neither file is committed or uploaded.
people = if File.exist?('data/local.json')
           JSON.parse(File.read('data/local.json'))
         else
           [{ 'id' => 'you', 'name' => 'Alex', 'date' => '1990-06-15', 'time' => '12:00', 'town' => 'York' },
            { 'id' => 'other', 'name' => 'Jo', 'date' => '1988-11-02', 'time' => '12:00', 'town' => 'Leeds' }]
         end
local = "<script>\nconst localPeople = #{inline_json(people)};\n#{File.read('js/local.js')}</script>\n"
head, body_end, tail = html.rpartition('</body>')
write_page('local.html', head + local + body_end + tail)
puts 'Built local.html (test mode, do not upload)'

# Local files cannot reliably fetch JSON. Supply the same page elements and
# data to tests.html, which loads the actual JS sources directly.
markup = html.split('<body>', 2).last.split('<script>', 2).first
File.write('test/fixture.js', <<~JS)
  document.getElementById('fixture').innerHTML = #{inline_json(markup)};
  #{scripts[1]}
  const pageSource = #{inline_json(html)};
  const counterSource = #{inline_json(File.read('count.html'))};
JS
puts 'Built test/fixture.js for tests.html'
