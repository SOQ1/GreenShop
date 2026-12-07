// node data/make_extra.js  -> data/extra.json
// Plain, label-based descriptions for products the books do not cover.
// Rule: only facts visible in the product name/pack (flavour, format, size). No health or dosage claims.
const fs = require("fs");
const USE_MN = "Найруулах арга, тун, хэрэглэх давтамж, найрлага, харшил үүсгэгч бодисын мэдээллийг савны шошгон дээрээс заавал уншиж хэрэглэнэ үү. Жирэмсэн, хөхүүл эх, байнга эм хэрэглэдэг эсвэл харшилтай бол эмчтэйгээ зөвлөлдөнө үү. Сэрүүн, хуурай газар, хүүхдийн гараас хол хадгална.";
const USE_EN = "Read the label on the pack for preparation, serving size, how often to use, ingredients and allergens. If you are pregnant, breastfeeding, taking medication or have allergies, ask your doctor first. Store in a cool, dry place away from children.";
const ASK_MN = "Амт, савлагааны талаар лавлах бол 72302163 дугаарт залгана уу.";
const ASK_EN = "Questions about flavour or pack? Call 72302163.";
const LABEL_MN = "Тун, найрлагыг савны шошгон дээрээс шалгана уу";
const LABEL_EN = "Check serving and ingredients on the pack label";

const X = {};
const add = (id, mn, en) => { X[id] = { mn, en }; };

const barMN = (s, extra) => ({ summary: s, usage: "Зууш болгон савнаас нь гаргаад шууд идэж болно. " + USE_MN, benefits: extra });
const barEN = (s, extra) => ({ summary: s, usage: "Eat as a snack straight from the wrapper. " + USE_EN, benefits: extra });

add("149K",
  barMN("H24 Achieve уургийн батончик, шоколадны үйрмэгтэй жигнэмэгийн амттай. Нэг хайрцагт 6 батончик.", ["Шоколадны үйрмэгтэй жигнэмэгийн амт", "Нэг хайрцагт 6 батончик", "Тусдаа савласан, авч явахад хялбар"]),
  barEN("H24 Achieve protein bar, chocolate chip cookie flavour. 6 bars per box.", ["Chocolate chip cookie flavour", "6 bars per box", "Individually wrapped, easy to carry"]));
add("150K",
  barMN("H24 Achieve уургийн батончик, хар шоколадны амттай. Нэг хайрцагт 6 батончик.", ["Хар шоколадны амт", "Нэг хайрцагт 6 батончик", "Тусдаа савласан, авч явахад хялбар"]),
  barEN("H24 Achieve protein bar, dark chocolate flavour. 6 bars per box.", ["Dark chocolate flavour", "6 bars per box", "Individually wrapped, easy to carry"]));
add("0260",
  barMN("Уургийн батончик, цитрус нимбэгний амттай.", ["Цитрус нимбэгний амт", "Тусдаа савласан, авч явахад хялбар"]),
  barEN("Protein bar, citrus lemon flavour.", ["Citrus lemon flavour", "Individually wrapped, easy to carry"]));
add("4473",
  { summary: "Формула 1 Экспресс батончик, цангис болон цагаан шоколадны амттай. Нийт 392 г (7 батончик × 56 г).", usage: "Хурдан хоол эсвэл зууш болгон идэж болно. " + USE_MN, benefits: ["Цангис ба цагаан шоколадны амт", "7 ширхэг тусдаа савласан батончик (56 г бүр)", "Гадуур явахад тохиромжтой"] },
  { summary: "Formula 1 Express bar, cranberry and white chocolate flavour. 392 g total (7 bars × 56 g).", usage: "Eat as a quick meal or snack. " + USE_EN, benefits: ["Cranberry and white chocolate flavour", "7 individually wrapped bars (56 g each)", "Easy to take on the go"] });
add("528K",
  { summary: "Уургийн бэлдэц, 480 г. Ундаа, коктейльдоо нэмж хэрэглэдэг нунтаг.", usage: "Хэрэглэх тун, хольж найруулах аргыг шошгон дээрээс үзнэ үү. " + USE_MN, benefits: ["Нунтаг хэлбэртэй, 480 г савлагаа", "Ундаа, коктейльтой хольж хэрэглэнэ"] },
  { summary: "Protein blend, 480 g. A powder to mix into drinks and shakes.", usage: "See the label for serving size and mixing. " + USE_EN, benefits: ["Powder format, 480 g pack", "Mixed into drinks or shakes"] });
add("4467",
  { summary: "Формула 1 уургийн коктейль, кремтэй жигнэмэгийн амттай. 550 г.", usage: "Нунтгийг шингэнтэй хольж коктейль болгон уудаг. " + USE_MN, benefits: ["Кремтэй жигнэмэгийн амт", "550 г савлагаа", "Формула 1 цуврал"] },
  { summary: "Formula 1 shake mix, cookies & cream flavour. 550 g.", usage: "Mix the powder with a liquid to make a shake. " + USE_EN, benefits: ["Cookies & cream flavour", "550 g pack", "Formula 1 range"] });
add("4465",
  { summary: "Формула 1 уургийн коктейль, кафе латте амттай. 550 г.", usage: "Нунтгийг шингэнтэй хольж коктейль болгон уудаг. " + USE_MN, benefits: ["Кафе латте амт", "550 г савлагаа", "Формула 1 цуврал"] },
  { summary: "Formula 1 shake mix, café latte flavour. 550 g.", usage: "Mix the powder with a liquid to make a shake. " + USE_EN, benefits: ["Café latte flavour", "550 g pack", "Formula 1 range"] });
add("172K",
  { summary: "Ургамлын гаралтай (веган) уургийн нунтаг, ваниль амттай.", usage: "Нунтгийг шингэнтэй хольж уудаг. " + USE_MN, benefits: ["Веган, ваниль амт", "Нунтаг хэлбэртэй"] },
  { summary: "Plant-based (vegan) protein powder, vanilla flavour.", usage: "Mix the powder with a liquid and drink. " + USE_EN, benefits: ["Vegan, vanilla flavour", "Powder format"] });
add("395K",
  { summary: "Формула 1 цувралын тахианы амттай зутан шөл.", usage: "Бэлтгэх аргыг шошгон дээрээс үзнэ үү. " + USE_MN, benefits: ["Тахианы амттай, давслаг хувилбар", "Формула 1 цуврал"] },
  { summary: "Formula 1 range, chicken-flavoured soup.", usage: "See the label for preparation. " + USE_EN, benefits: ["Savoury chicken flavour", "Formula 1 range"] });
const chipsMN = v => ({ summary: "Уургийн чипс, нэг хайрцагт 10 уут (хувилбар " + v + ").", usage: "Зууш болгон уутнаас нь шууд идэнэ. " + USE_MN + " " + ASK_MN, benefits: ["Нэг хайрцагт 10 уут", "Уут бүр тусдаа савласан", "Гэр, ажил, замдаа зуушлахад тохиромжтой"] });
const chipsEN = v => ({ summary: "Protein chips, box of 10 bags (variant " + v + ").", usage: "Eat straight from the bag. " + USE_EN + " " + ASK_EN, benefits: ["10 bags per box", "Individually bagged", "Handy snack at home, work or on the road"] });
add("141K", chipsMN("A"), chipsEN("A"));
add("142K", chipsMN("B"), chipsEN("B"));
add("110K",
  { summary: "Грин Макс Селект — Herbalife-ийн хүнсний нэмэлт.", usage: USE_MN, benefits: [LABEL_MN] },
  { summary: "Green Max Select — an Herbalife dietary supplement.", usage: USE_EN, benefits: [LABEL_EN] });
add("236K",
  { summary: "Фито Комплит — Herbalife-ийн хүнсний нэмэлт.", usage: USE_MN, benefits: [LABEL_MN] },
  { summary: "Phyto Complete — an Herbalife dietary supplement.", usage: USE_EN, benefits: [LABEL_EN] });
add("076K",
  { summary: "Коллагенийн комплекс, гүзээлзгэнийн амттай.", usage: USE_MN, benefits: ["Гүзээлзгэнийн амт", LABEL_MN] },
  { summary: "Collagen complex, strawberry flavour.", usage: USE_EN, benefits: ["Strawberry flavour", LABEL_EN] });
add("282K",
  { summary: "Найт Моуд — алтан цэцэг ба тоорын амттай нэмэлт. Нэрнээс нь харахад оройн хэрэглээнд зориулагдсан.", usage: USE_MN, benefits: ["Алтан цэцэг ба тоорын амт", "Хэрэглэх цаг, тунг савны шошгон дээрээс шалгана уу"] },
  { summary: "Night Mode — calendula and peach flavour supplement, named for evening use.", usage: USE_EN, benefits: ["Calendula and peach flavour", "Check timing and serving on the pack label"] });
add("530K",
  { summary: "Цайны хандтай ургамлын найруулдаг ундаа, манго болон луу жимсний амттай. 51 г.", usage: "Нунтгийг усанд хольж ундаа болгоно. " + USE_MN, benefits: ["Манго, луу жимсний амт", "51 г савлагаа", "Усанд найруулж уудаг"] },
  { summary: "Herbal drink mix with tea extract, mango and dragon fruit flavour. 51 g.", usage: "Mix with water to make a drink. " + USE_EN, benefits: ["Mango & dragon fruit flavour", "51 g pack", "Mixed with water"] });
add("0757",
  { summary: "Манго болон алоэ ургамлын өтгөрүүлсэн ундаа (концентрат).", usage: "Өтгөрүүлсэн тул усаар шингэлж уудаг. Харьцааг шошгон дээрээс үзнэ үү. " + USE_MN, benefits: ["Манго, алоэгийн амт", "Концентрат тул шингэлж хэрэглэнэ"] },
  { summary: "Mango and aloe herbal drink concentrate.", usage: "It is a concentrate, so dilute it with water. See the label for the ratio. " + USE_EN, benefits: ["Mango & aloe flavour", "Concentrate, diluted before drinking"] });
add("0765",
  { summary: "Алоэтой цэвэрлэгч гель. Арьс цэвэрлэхэд зориулагдсан.", usage: "Хэрэглэх аргыг шошгон дээрээс үзнэ үү. Нүдэнд орвол усаар сайн зайлна. Харшил, цочрол үүсвэл хэрэглэхээ зогсооно. Хүүхдийн гараас хол байлгана.", benefits: ["Алоэтой цэвэрлэгч гель", "Арьс цэвэрлэхэд зориулагдсан"] },
  { summary: "Aloe cleansing gel. Made for cleansing skin.", usage: "See the label for directions. Rinse well if it gets in your eyes. Stop using it if irritation or an allergic reaction occurs. Keep away from children.", benefits: ["Cleansing gel with aloe", "Made for cleansing skin"] });

fs.writeFileSync("data/extra.json", JSON.stringify(X, null, 1));
console.log(Object.keys(X).length + " products");
