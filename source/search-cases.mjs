// Real queries and the first result they should give: [query, title] or [query, title, neighbourhood or note].
// A title may be a pattern. Used by verify-search.mjs.
const RUST='Shota Rustaveli Avenue', AGMA='David Aghmashenebeli Avenue', CHAV='Ilia Chavchavadze Avenue', ABKH='Kote Abkhazi Street';
export const cases={
  streets:[
    ['rustaveli',RUST],['Rustaveli Avenue',RUST],['rustaveli ave',RUST],['Shota Rustaveli',RUST],['rustaveli shota avenue',RUST],['rusta',RUST],['rustaveli aven',RUST],
    ['რუსთაველი',RUST],['რუსთაველის გამზირი',RUST],['რუსთაველის გამზ.',RUST],['რუსთაველის',RUST],['rustavelis gamziri',RUST],['rustaveli tbilisi',RUST],['avenue rustaveli',RUST],
    ['chavchavadze',CHAV],['chavchavadze ave',CHAV],['i. chavchavadze ave',CHAV],['ილია ჭავჭავაძე',CHAV],['ჭავჭავაძის გამზ',CHAV],['ი. ჭავჭავაძის გამზირი',CHAV],
    ['aghmashenebeli',AGMA],['agmashenebeli ave',AGMA],['აღმაშენებელი',AGMA],['აღმაშენებლის გამზირი',AGMA],['d. agmashenebeli',AGMA],
    ['leonidze','Giorgi Leonidze Street','Sololaki'],['ლეონიძის ქუჩა','Giorgi Leonidze Street','Sololaki'],['leonidze st','Giorgi Leonidze Street','Sololaki'],['kostava','Merab Kostava Street'],['კოსტავა','Merab Kostava Street'],
    ['marjanishvili','Kote Marjanishvili Street'],['მარჯანიშვილი','Kote Marjanishvili Street'],['marjanishvili square','Marjanishvili Square'],['abashidze','Irakli Abashidze Street','Vake'],['pekini','Pekini Avenue'],['პეკინის გამზირი','Pekini Avenue'],
    ['barnov','Vasil Barnov Street'],['ბარნოვის ქ.','Vasil Barnov Street'],['vazha pshavela','Vazha-Pshavela Avenue'],['vazha-pshavela ave','Vazha-Pshavela Avenue'],['ვაჟა ფშაველა','Vazha-Pshavela Avenue'],['vazhapshavela','Vazha-Pshavela Avenue'],
    ['pushkin','Alexander Pushkin Street'],['nutsubidze','Shalva Nutsubidze Street'],['ნუცუბიძე','Shalva Nutsubidze Street'],['melikishvili','Petre Melikishvili Avenue'],['petriashvili','Vasil Petriashvili Street'],['tabidze','Galaktion Tabidze Street'],
    ['kote abkhazi',ABKH],['აფხაზის ქუჩა',ABKH],['shartava','Zhiuli Shartava Street'],['26 may square','26 May Square'],['queen tamar','Tamar Mepe Avenue'],
    ['leonidze kaklebi','Giorgi Leonidze Street','Kaklebi'],['rustaveli 2nd lane','Shota Rustaveli 2nd Lane'],['რუსთაველის II შესახვევი','Shota Rustaveli 2nd Lane'],['kakheti highway','Kakheti Highway'],['проспект Руставели',RUST],['Чавчавадзе',CHAV]
  ],
  spelling:[
    ['tsereteli','Akaki Tsereteli Avenue'],['cereteli','Akaki Tsereteli Avenue'],['kazbegi','Alexander Kazbegi Avenue'],['qazbegi','Alexander Kazbegi Avenue'],['xetagurovi','Kosta Khetagurov Street'],['khetagurov','Kosta Khetagurov Street'],
    ['tsintsadze','Sulkhan Tsintsadze Street'],['cincadze','Sulkhan Tsintsadze Street'],['marjanishvilli','Kote Marjanishvili Street'],['kostva','Merab Kostava Street'],['chavchavadse ave',CHAV],['rustavelli',RUST],['rustvaeli',RUST],["ch'avch'avadze",CHAV],
    ['rustaveli avenew',RUST],['nucubidze','Shalva Nutsubidze Street'],['peking avenue','Pekini Avenue'],['zubalashvili','Dzmebi Zubalashvilebi Street'],['jvania','Nino Zhvania Street'],['აღმაშენებელის',AGMA],
    ['რუსტაველი',RUST],['WavWavaZe',CHAV],['ცჰავცჰავაძე',CHAV],['რუსთაველი ავე',/Rustaveli/],['кгыефмудш',RUST],['aRmaSenebeli',AGMA]
  ],
  former:[['leselidze',ABKH],['ლესელიძე',ABKH],['plekhanov',AGMA],['plekhanov ave',AGMA],['პლეხანოვი',AGMA],['pavlov street','Alexander Kazbegi Avenue'],['kirov','Giorgi Leonidze Street','Sololaki'],['lenin street','Merab Kostava Street']],
  addresses:[
    ['rustaveli 24',RUST+' 24'],['24 Rustaveli Ave',RUST+' 24'],['რუსთაველის 24',RUST+' 24'],['რუსთაველის გამზირი 24',RUST+' 24'],['rustaveli avenue, 24',RUST+' 24'],['rustaveli N24',RUST+' 24'],['24 rustaveli ave tbilisi',RUST+' 24'],
    ['chavchavadze ave 37',/^Ilia Chavchavadze Avenue 37/],['tsereteli 116','Akaki Tsereteli Avenue 116'],['barnovi 30','Vasil Barnov Street 30'],['griboedov 12','Aleksandre Griboedov Street 12'],['ი. აბაშიძის ქ. 20','Irakli Abashidze Street 20'],
    ['vazhapshavela 45','Vazha-Pshavela Avenue 45'],['agmashenebeli ave 100',/^David Aghmashenebeli Avenue 100/],['rustavelli 24',RUST+' 24'],['kostava 7777',/^Merab Kostava Street \d/,'missing'],['pekini 14','Pekini Avenue 14'],['leselidze 8','Kote Abkhazi Street 8']
  ],
  places:[
    ['Dinamo Arena','Dinamo Arena'],['დინამო არენა','Dinamo Arena'],['Freedom Square','Freedom Square and City Hall'],['თავისუფლების მოედანი','Freedom Square and City Hall'],['liberty square','Freedom Square and City Hall'],['narikala','Narikala Fortress'],['sameba','Holy Trinity Cathedral'],
    ['სამება','Holy Trinity Cathedral'],['Turtle Lake','Turtle Lake'],['tbilisi mall','Tbilisi Mall'],['vake','Vake'],['ვაკე','Vake'],['vake park','Vake Park'],['ვაკის პარკი','Vake Park'],['mtatsminda','Mtatsminda'],['old tbilisi','Old Tbilisi'],
    ['rustaveli metro','Rustaveli Metro'],['metro didube','Didube Metro'],['rustaveli theatre','Rustaveli Theatre'],['peace bridge','Peace Bridge'],['US Embassy',/Embassy/],['kartlis deda','Mother of Georgia'],['fabrika','Fabrika'],['tbilisi zoo','Tbilisi Zoo'],['naricala','Narikala Fortress'],['m² mirtskhulava','m² at Mirtskhulava'],['m² მირცხულავაზე','m² at Mirtskhulava'],['m2 მირცხულავაზე','m² at Mirtskhulava'],['mega didube','Mega Didube'],['ვეფხი და მოყმე','The Tiger and the Youth'],['vepkhi da mokme','The Tiger and the Youth'],['tiger and youth','The Tiger and the Youth'],
    ['m2 chubinashvili','m² at Chubinashvili'],['m² ჩუბინაშვილზე','m² at Chubinashvili'],['m2 chavchavadze','m² at Chavchavadze'],['m² ჭავჭავაძეზე','m² at Chavchavadze'],['m2 hippodrome 2','m² at Hippodrome 2'],['m² იპოდრომთან 2','m² at Hippodrome 2'],['m2 kazbegi','m² at Kazbegi'],['m² ყაზბეგზე','m² at Kazbegi'],['m2 kazbegi 2','m² at Kazbegi 2'],['m² ყაზბეგზე 2','m² at Kazbegi 2'],['m2 chkondideli','m² at Chkondideli'],['m² ჭყონდიდელზე','m² at Chkondideli'],['m2 mtatsminda park','m² at Mtatsminda Park'],['m² მთაწმინდის პარკთან','m² at Mtatsminda Park'],['m2 nutsubidze','m² at Nutsubidze'],['m² ნუცუბიძეზე','m² at Nutsubidze'],['m2 nutsubidze 2','m² at Nutsubidze 2'],['m² ნუცუბიძეზე 2','m² at Nutsubidze 2'],['m2 melikishvili','m² at Melikishvili'],['m² მელიქიშვილზე','m² at Melikishvili'],['m2 tamarashvili','m² at Tamarashvili'],['m² თამარაშვილზე','m² at Tamarashvili'],['m2 gobronidze','m² at Gobronidze'],['m² გობრონიძეზე','m² at Gobronidze'],['m2 hippodrome','m² Hippodrome'],['m² იპოდრომთან','m² Hippodrome'],['m3 saburtalo','m³ Saburtalo'],['მ3 საბურთალო','m³ Saburtalo'],['m2 highlight','m² Highlight'],['optima isani','Optima Isani'],['ოპტიმა ისანი','Optima Isani'],['m2 outline','m² Outline'],['skyline residence','Skyline Residence'],['სქაილაინ რეზიდენსი','Skyline Residence']
  ],
  brands:[
    ['spar',/^SPAR · /],['SPAR',/^SPAR · /],['სპარი',/^SPAR · /],['nikora',/^Nikora/],['ნიკორა',/^Nikora/],['2 nabiji',/^2 Nabiji/],['carefour',/^Carrefour/],["McDonald's",/^McDonald’s/],['mcdonalds',/^McDonald’s/],['aversy',/^Aversi/],['bank of georgia','Bank of Georgia HQ'],
    ['pharmacy',/·/],['university',/Universit|Academy|·/],['სკოლა',/School|№|·/],['school 51',/№\s*51/],['№221',/№\s*221/],['აფთიაქი',/·/],['petrol station',/·/],['metro',/Metro$/],['subway',/^Subway/],['spar leonidze','SPAR · Giorgi Leonidze Street'],['nikora 985',/№985/],['spar agmashenebeli',/^SPAR · David Aghmashenebeli/]
  ]
};
