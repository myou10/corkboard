// Từ điển nhỏ Việt → Anh cho ô tìm sticker.
// Thư viện emoji (Fluent / Noto) chỉ có từ khóa tiếng Anh, nên khi người dùng gõ tiếng Việt
// (đã bỏ dấu, chữ thường) ta đổi từng từ sang các từ tiếng Anh tương ứng rồi tìm.
// Cụm 2 chữ (vd. "tra sua") được thử trước từ đơn. Dấu _ nối cụm tiếng Anh phải đi liền nhau (bubble_tea).
export const VI_WORDS = {
  // cảm xúc, mặt
  'mat cuoi': 'smile grin smiling', cuoi: 'smile laugh grin joy', khoc: 'cry tear sob', buon: 'sad pensive disappointed frown',
  vui: 'happy joy smile grin', 'tuc gian': 'angry rage', gian: 'angry rage pout', so: 'fear scream fearful', 'ngac nhien': 'surprise astonished wow',
  hon: 'kiss', 'yeu thuong': 'love heart', yeu: 'love heart', thich: 'like love heart', 'de thuong': 'cute smiling heart',
  mat: 'face', ngu: 'sleep sleeping zzz', met: 'tired weary exhausted', om: 'sick hug ill', 'om ap': 'hug', 'suy nghi': 'thinking think',
  'ma hong': 'blush', ngai: 'shy blush flushed', 'nhay mat': 'wink', 'le luoi': 'tongue', 'binh tinh': 'relieved calm',
  'tim vo': 'broken_heart', tim: 'heart', 'trai tim': 'heart', 'lap lanh': 'sparkle sparkles glowing', sao: 'star', 'ngoi sao': 'star',
  // người, cơ thể
  nguoi: 'person people man woman', 'con trai': 'boy man', 'con gai': 'girl woman', 'em be': 'baby', be: 'baby child',
  'dan ong': 'man', 'phu nu': 'woman', 'ong gia': 'old_man', 'ba gia': 'old_woman', 'gia dinh': 'family', 'cap doi': 'couple',
  tay: 'hand', 'vay tay': 'wave', 'vo tay': 'clap', 'ngon tay': 'finger', 'ngon cai': 'thumbs', chan: 'foot leg', 'dau chan': 'paw footprints',
  mieng: 'mouth lips', moi: 'lips', tai: 'ear', mui: 'nose', toc: 'hair', 'co bap': 'muscle flexed',
  'cong chua': 'princess', 'hoang tu': 'prince', 'thien than': 'angel halo', 'phu thuy': 'mage witch', 'ong gia noel': 'santa',
  'bac si': 'doctor health', 'giao vien': 'teacher', 'hoc sinh': 'student', 'dau bep': 'cook chef', 'canh sat': 'police',
  // động vật
  'con vat': 'animal', 'dong vat': 'animal', meo: 'cat', cho: 'dog', cun: 'dog puppy', gau: 'bear', 'gau truc': 'panda',
  tho: 'rabbit bunny', chuot: 'mouse rat hamster', 'chuot hamster': 'hamster', heo: 'pig', lon: 'pig', bo: 'cow ox', ga: 'chicken rooster hen chick',
  'ga con': 'chick baby_chick', vit: 'duck', chim: 'bird', 'chim canh cut': 'penguin', 'canh cut': 'penguin', cu: 'owl', ech: 'frog',
  ca: 'fish', 'ca heo': 'dolphin', 'ca voi': 'whale', 'ca map': 'shark', rua: 'turtle', ran: 'snake', 'khung long': 'dinosaur sauropod t-rex',
  khi: 'monkey', ngua: 'horse', 'ky lan': 'unicorn', 'ho': 'tiger', 'su tu': 'lion', 'cao': 'fox', 'soi': 'wolf', voi: 'elephant',
  'huou cao co': 'giraffe', huou: 'deer', 'ngua van': 'zebra', cuu: 'sheep ewe ram', de: 'goat', 'lac da': 'camel', 'chuot tui': 'kangaroo',
  'koala': 'koala', buom: 'butterfly', ong: 'bee honeybee', 'bo rua': 'lady_beetle ladybug', kien: 'ant', 'oc sen': 'snail', nhen: 'spider',
  muc: 'squid octopus', 'bach tuoc': 'octopus', cua: 'crab', tom: 'shrimp lobster', 'sua': 'milk', rong: 'dragon',
  // thiên nhiên, thời tiết
  'thien nhien': 'nature plant', hoa: 'flower blossom', 'hoa hong': 'rose', 'hoa anh dao': 'cherry_blossom', 'huong duong': 'sunflower',
  'hoa tulip': 'tulip', la: 'leaf leaves', cay: 'tree plant', 'xuong rong': 'cactus', nam: 'mushroom', 'co 4 la': 'four_leaf_clover',
  'mat troi': 'sun', 'con mat': 'eye', 'qua bo': 'avocado', 'con so': 'number keycap', nang: 'sun sunny', 'mat trang': 'moon', trang: 'moon white', may: 'cloud', mua: 'rain umbrella', tuyet: 'snow snowflake snowman',
  'cau vong': 'rainbow', 'sam set': 'lightning zap', gio: 'wind', lua: 'fire flame', nuoc: 'water droplet', bien: 'ocean wave beach',
  'trai dat': 'earth globe world', nui: 'mountain', 'nui lua': 'volcano', 'sao bang': 'shooting_star comet', 'thoi tiet': 'weather',
  // đồ ăn, uống
  'do an': 'food', an: 'food eat', 'thuc an': 'food', 'do uong': 'drink beverage', uong: 'drink',
  'tra sua': 'bubble_tea boba', tra: 'tea', 'ca phe': 'coffee hot_beverage', 'nuoc ngot': 'soda cup_with_straw', bia: 'beer', ruou: 'wine', 'sua': 'milk',
  banh: 'cake bread cookie', 'banh kem': 'cake shortcake birthday', 'banh sinh nhat': 'birthday_cake', 'banh mi': 'bread baguette sandwich',
  'banh quy': 'cookie', 'banh donut': 'doughnut', kem: 'ice cream', keo: 'candy lollipop', 'socola': 'chocolate', 'chocolate': 'chocolate',
  com: 'rice', 'com nam': 'rice_ball onigiri', mi: 'noodle ramen spaghetti', pho: 'noodle steaming bowl', 'sushi': 'sushi', pizza: 'pizza',
  'hamburger': 'hamburger burger', 'khoai tay': 'potato fries', trung: 'egg', thit: 'meat', 'ga ran': 'poultry_leg', 'xuc xich': 'hot_dog sausage',
  'trai cay': 'fruit', 'hoa qua': 'fruit', tao: 'apple', chuoi: 'banana', cam: 'orange tangerine', 'dau tay': 'strawberry', dua: 'watermelon pineapple coconut melon',
  'dua hau': 'watermelon', 'dua leo': 'cucumber', nho: 'grapes', dao: 'peach', le: 'pear', 'anh dao': 'cherries', chanh: 'lemon lime',
  'ca rot': 'carrot', ngo: 'corn', ot: 'pepper chili', 'ca chua': 'tomato', 'rau': 'vegetable broccoli salad',
  // đồ vật, học tập, công việc
  'do vat': 'object', sach: 'book books', vo: 'notebook', 'so tay': 'notebook', but: 'pen pencil crayon', 'but chi': 'pencil', thuoc: 'ruler pill',
  'cai keo': 'scissors', 'may tinh': 'computer laptop', 'dien thoai': 'phone mobile', 'dong ho': 'clock watch', lich: 'calendar',
  'hoc': 'study school book', 'hoc tap': 'study school book', truong: 'school', 'tot nghiep': 'graduation', 'y tuong': 'idea light_bulb',
  'may anh': 'camera', anh: 'photo camera picture', 'tranh': 'painting art', nhac: 'music note', 'tai nghe': 'headphone', 'dan': 'guitar piano violin',
  qua: 'gift present', 'hop qua': 'gift wrapped', 'bong bay': 'balloon', no: 'ribbon bow', 'ruy bang': 'ribbon', thu: 'letter envelope mail',
  'phong bi': 'envelope', 'chia khoa': 'key', khoa: 'lock key', tien: 'money dollar coin fairy', 'tui xach': 'handbag purse bag',
  'ao': 'shirt dress coat', vay: 'dress skirt', 'giay': 'shoe', mu: 'hat cap', 'kinh': 'glasses', 'nhan': 'ring', 'vuong mien': 'crown',
  'son moi': 'lipstick', 'guong': 'mirror', 'nen': 'candle', 'den': 'light lamp bulb', 'ghim': 'pushpin pin', 'kep giay': 'paperclip',
  // hoạt động, lễ hội
  'the thao': 'sport ball', bong: 'ball', 'bong da': 'soccer', 'bong ro': 'basketball', 'boi': 'swim', 'chay': 'run running', 'nhay mua': 'dance dancing',
  'tiec': 'party', 'sinh nhat': 'birthday', 'chuc mung': 'party popper confetti tada', 'giang sinh': 'christmas santa', noel: 'christmas santa',
  'tet': 'red_envelope firecracker lantern', 'phao hoa': 'fireworks sparkler', 'halloween': 'jack-o-lantern pumpkin ghost', 'ma': 'ghost',
  'bi ngo': 'pumpkin jack-o-lantern', 'tro choi': 'game video_game', 'game': 'game', 'cup': 'trophy', 'huy chuong': 'medal',
  // du lịch, địa điểm
  'du lich': 'travel airplane luggage', 'may bay': 'airplane', 'xe hoi': 'car automobile', 'o to': 'car automobile', 'xe dap': 'bicycle bike',
  'xe may': 'motor scooter motorcycle', 'tau': 'train ship', 'thuyen': 'boat sailboat', 'nha': 'house home', 'lau dai': 'castle',
  'ten lua': 'rocket', 'vu tru': 'rocket planet', 'hanh tinh': 'planet', 'bien bao': 'sign',
  // ký hiệu
  'dau tich': 'check_mark', dung: 'check', sai: 'cross mark', 'dau hoi': 'question', 'dau cham than': 'exclamation', 'mui ten': 'arrow', '100': 'hundred points 100',
  // ngôn từ chung
  dong: 'animated', 'hinh dong': 'animated',
};
