// Local test mode, only in local.html. Fills the real birth form for each person.
for(const person of localPeople){
  $('birth-'+person.id).click()
  $('birthName').value=person.name
  $('birthday').value=person.date
  $('birthtime').value=person.time
  $('town').value=person.town
  searchTown()
  const choice=[...$('place').options].findIndex(option=>option.value!=='')
  $('place').selectedIndex=choice
  $('cool').checked=true
  $('birthForm').requestSubmit()
  // A rejected entry leaves the form open with its error showing.
  if($('birth').open)break
}
