// 여행·생존 키트 데이터와 로마자 변환 (서버 없이 앱 안에 들어 있는 정보)
// 이동 시간·계절은 대략적인 안내예요. 출시 전 최신 정보로 다시 확인하세요.
window.REGIONS = [
{id:'seoul',ko:'서울',en:'Seoul',tag:'Palaces by day, K-beauty and cafés by night',blurb:'Old palaces next to glass towers. Start here for K-beauty shopping, cafés and K-pop spots.',themes:['K-drama spots','Food','History'],bg:'#EEF0FF',ink:'#4338CA',fromSeoul:'You are here',season:'Apr–May, Sep–Oct',days:'3 days',host:'MJ',
 course:[{title:'Palaces & old Seoul',stops:[['10:00','Gyeongbokgung Palace','Wear hanbok and entry is free'],['13:00','Bukchon Hanok Village','People live here, so keep voices low'],['15:30','Insadong & Ssamziegil','Tea houses and Korean crafts'],['18:30','Gwangjang Market','Mung bean pancakes and mini gimbap']]},
  {title:'Trendy Seoul',stops:[['11:00','Seongsu-dong','Warehouse cafés and brand pop-ups'],['15:00','Myeongdong','K-beauty shopping street'],['19:30','N Seoul Tower','Night view over the city']]},
  {title:'Youth & the river',stops:[['12:00','Hongdae','Street busking and indie shops'],['17:00','Yeouido Hangang Park','Chimaek picnic: delivery comes to the park']]}],
 spots:[['Gyeongbokgung Palace','경복궁','History','The main royal palace, built in 1395. Catch the guard-changing ceremony.'],['Bukchon Hanok Village','북촌 한옥마을','History','Alleys of traditional houses between two palaces.'],['Seongsu-dong','성수동','Trendy','Seoul’s café and pop-up store district.'],['Myeongdong','명동','Shopping','K-beauty stores and street food stalls.'],['Yeouido Hangang Park','여의도 한강공원','Nature','Picnics, bikes and night views on the Han River.']],
 eat:[['빈대떡','Mung bean pancake at Gwangjang Market'],['치맥','Fried chicken and beer by the river'],['떡볶이','Spicy rice cakes, sold everywhere']],
 phrases:[['여기 어떻게 가요?','How do I get here?'],['한복 입으면 무료예요?','Is it free if I wear hanbok?'],['포장해 주세요','To go, please']],
 script:['서울 처음이에요?','어디 제일 가 보고 싶어요?','경복궁은 한복 입으면 무료예요!','성수동 카페도 꼭 가 보세요.']},
{id:'busan',ko:'부산',en:'Busan',tag:'Beaches, seafood and night views',blurb:'Korea’s second city by the sea: beaches, fish markets and colorful hillside villages.',themes:['Food','Nature'],bg:'#E0F2FE',ink:'#0369A1',fromSeoul:'KTX about 2h 30m',season:'Jun–Sep',days:'2 days',host:'HS',
 course:[{title:'By the sea',stops:[['10:00','Haeundae Beach','Korea’s most famous beach'],['12:00','Haeundae Blueline Park','Sky capsule along the coast'],['20:00','Gwangalli Beach','Gwangan Bridge lights up at night']]},
  {title:'Old Busan',stops:[['10:00','Gamcheon Culture Village','Pastel houses on the hillside'],['13:00','Jagalchi Fish Market','Pick fish downstairs, eat it upstairs'],['15:00','BIFF Square','Ssiat hotteok, seed-filled sweet pancakes']]}],
 spots:[['Haeundae Beach','해운대','Nature','The busiest beach in summer, with a long boardwalk.'],['Gamcheon Culture Village','감천문화마을','Culture','Colorful houses and murals up the hill.'],['Jagalchi Fish Market','자갈치시장','Food','Korea’s best-known seafood market.'],['Gwangalli Beach','광안리','Nature','Best view of Gwangan Bridge at night.'],['Haedong Yonggungsa','해동용궁사','History','A temple right on the sea cliffs.']],
 eat:[['돼지국밥','Pork rice soup, Busan’s soul food'],['밀면','Cold wheat noodles'],['씨앗호떡','Seed-filled sweet pancake']],
 phrases:[['회 한 접시 얼마예요?','How much for a plate of sashimi?'],['바다 보이는 자리 있어요?','Is there a seat with a sea view?'],['뭐하노?','“What are you doing?” in Busan dialect']],
 script:['부산 와 봤어요?','해운대랑 광안리 중에 어디 가고 싶어요?','돼지국밥 먹어 봤어요?','부산 사투리로 "뭐 해?"는 "뭐하노?"예요!']},
{id:'jeju',ko:'제주',en:'Jeju Island',tag:'Volcanic island of tangerines and ocean roads',blurb:'A volcanic island with craters, black stone walls, tangerine farms and turquoise beaches.',themes:['Nature','Food'],bg:'#FFEDD5',ink:'#C2410C',fromSeoul:'Flight about 1h 10m',season:'Apr–Jun, Sep–Nov',days:'3 days',host:'JY',
 course:[{title:'East coast',stops:[['06:30','Seongsan Ilchulbong','Sunrise from a volcanic crater'],['10:00','Udo Island','Short ferry ride, rent an e-bike'],['16:00','Seopjikoji','Coastal walk with mountain views']]},
  {title:'Mountain & west',stops:[['09:00','Hallasan (Eorimok trail)','An easier route up Korea’s highest mountain'],['14:00','Osulloc Tea Museum','Green tea fields and tea ice cream'],['17:00','Hyeopjae Beach','Sunset over clear green water']]},
  {title:'Market & cafés',stops:[['10:00','Dongmun Market','Tangerines and street food'],['14:00','Aewol coast','Ocean-view cafés']]}],
 spots:[['Seongsan Ilchulbong','성산일출봉','Nature','A crater rising from the sea, UNESCO World Heritage.'],['Hallasan','한라산','Nature','The highest mountain in South Korea.'],['Udo Island','우도','Nature','Small island with white sand beaches.'],['Hyeopjae Beach','협재해수욕장','Nature','Shallow emerald water, great for sunset.'],['Dongmun Market','동문시장','Food','Jeju’s biggest traditional market.']],
 eat:[['흑돼지','Jeju black pork barbecue'],['고기국수','Pork noodle soup'],['한라봉','Hallabong tangerine']],
 phrases:[['렌터카 어디서 빌려요?','Where can I rent a car?'],['한라봉 하나 주세요','One hallabong, please'],['일출 몇 시예요?','What time is sunrise?']],
 script:['제주도 가 본 적 있어요?','렌터카 운전할 수 있어요?','흑돼지는 꼭 먹어야 해요!','바다랑 산 중에 뭐가 더 좋아요?']},
{id:'gyeongju',ko:'경주',en:'Gyeongju',tag:'A museum without walls',blurb:'Capital of the Silla kingdom for nearly 1,000 years: royal tombs, temples and ponds lit at night.',themes:['History'],bg:'#EDE9FE',ink:'#6D28D9',fromSeoul:'KTX about 2h',season:'Apr, Oct–Nov',days:'1–2 days',host:'YJ',
 course:[{title:'Silla in a day',stops:[['09:30','Bulguksa Temple','UNESCO temple from the 8th century'],['11:30','Seokguram Grotto','Stone Buddha facing the East Sea'],['14:30','Daereungwon Tomb Complex','Grass-covered royal tombs'],['16:30','Cheomseongdae','One of East Asia’s oldest observatories'],['19:00','Donggung Palace & Wolji Pond','Best when lit up at night']]},
  {title:'Slow day',stops:[['10:00','Hwangnidan-gil','Hanok cafés and small shops'],['13:00','Gyeongju National Museum','See the Silla gold crowns']]}],
 spots:[['Bulguksa Temple','불국사','History','UNESCO World Heritage temple.'],['Seokguram Grotto','석굴암','History','A granite Buddha in a mountain grotto.'],['Daereungwon','대릉원','History','Park of giant royal tombs.'],['Donggung & Wolji','동궁과 월지','History','Palace pond with a famous night view.'],['Hwangnidan-gil','황리단길','Trendy','Gyeongju’s café street.']],
 eat:[['황남빵','Red bean pastry from Gyeongju'],['쌈밥','Rice with lettuce wraps'],['찰보리빵','Barley bread with red bean']],
 phrases:[['입장료가 얼마예요?','How much is the entrance fee?'],['사진 찍어 주실 수 있어요?','Could you take a photo of me?'],['자전거 빌릴 수 있어요?','Can I rent a bike?']],
 script:['경주는 신라의 수도였어요.','역사 좋아해요?','밤에 동궁과 월지 꼭 보세요.','황남빵 먹어 봤어요?']},
{id:'jeonju',ko:'전주',en:'Jeonju',tag:'Hanok village and the home of bibimbap',blurb:'Walk a village of over 700 hanok houses in hanbok, then eat through the night market.',themes:['Food','History'],bg:'#DCFCE7',ink:'#15803D',fromSeoul:'KTX about 1h 40m',season:'Apr–May, Oct',days:'1 day',host:'DW',
 course:[{title:'Hanok day',stops:[['10:00','Jeonju Hanok Village','Rent a hanbok and stroll'],['11:30','Gyeonggijeon Shrine','Royal portrait hall and bamboo paths'],['13:00','Jeonju bibimbap lunch','Try it where it comes from'],['16:00','Omokdae','View over the hanok rooftops'],['19:00','Nambu Market night market','Street food on weekend evenings']]}],
 spots:[['Jeonju Hanok Village','전주한옥마을','History','Hundreds of traditional houses in the city center.'],['Gyeonggijeon Shrine','경기전','History','Holds the portrait of King Taejo of Joseon.'],['Jeondong Cathedral','전동성당','History','A red-brick cathedral facing the hanok village.'],['Omokdae','오목대','Nature','Short hill with a rooftop view.'],['Nambu Market','남부시장','Food','Traditional market with a youth mall upstairs.']],
 eat:[['비빔밥','Mixed rice, Jeonju’s famous dish'],['콩나물국밥','Bean sprout rice soup'],['수제 초코파이','Jeonju’s handmade choco pie']],
 phrases:[['한복 대여 얼마예요?','How much is hanbok rental?'],['안 맵게 해 주세요','Not spicy, please'],['잘 먹었습니다','Thank you for the meal (after eating)']],
 script:['전주는 비빔밥으로 유명해요.','한복 입어 보고 싶어요?','야시장은 주말 저녁에 열려요.','매운 거 잘 먹어요?']},
{id:'gangneung',ko:'강릉',en:'Gangneung & Sokcho',tag:'East coast coffee, beaches and drama spots',blurb:'A coffee street by the sea, K-drama and K-pop photo spots, and Seoraksan mountain nearby.',themes:['K-drama spots','Nature','Food'],bg:'#FCE7F3',ink:'#BE185D',fromSeoul:'KTX about 1h 50m',season:'Jul–Aug, Oct',days:'2 days',host:'TH',
 course:[{title:'Gangneung',stops:[['10:00','Anmok Coffee Street','Cafés facing the beach'],['13:00','Chodang Tofu Village','Soft tofu lunch'],['15:00','Gyeongpo Beach','Long sandy beach'],['17:00','Yeongjin Beach, Jumunjin','The breakwater from the drama "Goblin"']]},
  {title:'Sokcho',stops:[['09:00','Seoraksan National Park','Cable car up to Gwongeumseong'],['14:00','Sokcho Jungang Market','Fried chicken and squid sundae'],['16:00','Yeonggeumjeong','Pavilion on rocks over the sea']]}],
 spots:[['Anmok Coffee Street','안목 커피거리','Food','A row of cafés right on the beach.'],['Yeongjin Beach','영진해변','K-drama','Breakwater from the drama "Goblin".'],['Hyangho Beach BTS bus stop','향호해변','K-pop','Bus stop set from a BTS album shoot.'],['Seoraksan','설악산','Nature','Granite peaks, famous for fall colors.'],['Sokcho Jungang Market','속초중앙시장','Food','Seafood and fried chicken to take away.']],
 eat:[['초당순두부','Chodang soft tofu'],['물회','Cold spicy raw fish soup'],['오징어순대','Stuffed squid']],
 phrases:[['바다 보이는 카페 추천해 주세요','Recommend a café with a sea view'],['케이블카 몇 시까지 해요?','Until what time does the cable car run?'],['여기서 드라마 찍었어요?','Was a drama filmed here?']],
 script:['강릉은 커피로 유명해요.','K-드라마 좋아해요?','주문진에서 "도깨비" 찍었어요.','설악산 가 봤어요?']}
];
window.KIT = {subway:{label:'Subway',items:[['T머니 카드 충전해 주세요','Please top up my T-money card'],['이 역에서 갈아타요?','Do I transfer at this station?'],['몇 번 출구예요?','Which exit number is it?']]},
 store:{label:'Convenience store',items:[['봉투 필요 없어요','I don’t need a bag'],['데워 주세요','Please heat it up'],['카드 돼요?','Can I pay by card?']]},
 taxi:{label:'Taxi',items:[['여기로 가 주세요','Please take me here'],['얼마나 걸려요?','How long does it take?'],['여기서 세워 주세요','Please stop here']]},
 pharmacy:{label:'Pharmacy',items:[['두통약 있어요?','Do you have headache medicine?'],['하루에 몇 번 먹어요?','How many times a day do I take it?'],['소화제 주세요','Digestive medicine, please']]},
 food:{label:'Restaurant',items:[['두 명이에요','Two people'],['덜 맵게 해 주세요','Less spicy, please'],['계산해 주세요','The bill, please']]}};
window.KIT_KO = {subway:'지하철',store:'편의점',taxi:'택시',pharmacy:'약국',food:'식당'};
function romanize(t){
 const I=['g','kk','n','d','tt','r','m','b','pp','s','ss','','j','jj','ch','k','t','p','h'],V=['a','ae','ya','yae','eo','e','yeo','ye','o','wa','wae','oe','yo','u','wo','we','wi','yu','eu','ui','i'],F=['','k','k','k','n','n','n','t','l','k','m','l','l','l','p','l','m','p','p','t','t','ng','t','t','k','t','p','t'],LK={1:'g',2:'kk',4:'n',7:'d',8:'r',16:'m',17:'b',19:'s',20:'ss',22:'j',23:'ch',24:'k',25:'t',26:'p',27:''};
 const a=[...t].map(c=>{const n=c.charCodeAt(0)-0xAC00;return n>=0&&n<11172?{i:Math.floor(n/588),m:Math.floor(n%588/28),f:n%28}:{c}});
 a.forEach(x=>{if(x.c===undefined){x.I=I[x.i];x.F=F[x.f]}});
 for(let k=0;k<a.length-1;k++){const x=a[k],y=a[k+1];if(x.c!==undefined||y.c!==undefined||!x.f)continue;
  if(y.i===11&&LK[x.f]!==undefined){y.I=LK[x.f];x.F=''}else if(x.f===8&&y.i===5){x.F='l';y.I='l'}}
 return a.map(x=>x.c!==undefined?x.c:x.I+V[x.m]+x.F).join('');
}
window.romanize = romanize;
