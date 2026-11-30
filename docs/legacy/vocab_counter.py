"""Count how many practice sentences use each vocabulary word, and write the
counts into the vocabulary tables of the notes file.

Usage: python3 vocab_counter.py turkic-mongolian-notes.md
"""
import re
import sys

# English key -> (tr, uz, kz, mn) lists of regex stems (matched lowercase)
STEMS = {
    # Verbs
    "learn": (["öğren"], ["oʻrgan"], ["үйрен"], ["сур"]),
    "become": (["oldu", "olur"], ["boʻl"], ["болд", "болса"], ["болл", "болсон"]),
    "get cold": (["hava soğud"], ["sovid"], ["суытт"], ["хүйтэрл"]),
    "cool down (food/drink)": (["çay soğud"], ["sovib"], ["суып"], ["хөрч"]),
    "get hot / warm up": (["ısın"], ["isid"], ["ысыд"], ["халл"]),
    "do": (["yap"], ["qil"], ["жаса", "істеме"], ["хий"]),
    "watch": (["izli"], ["koʻryap"], ["көріп"], ["үзэж"]),
    "use": (["kullan"], ["ishlat"], ["қолдан"], ["хэрэглэ"]),
    "ask": (["bana sor", "sormak", "sordum"], ["soʻra"], ["менен сұра", "сұрағым келді", "сұрадым"], ["асуугаарай", "асуумаар", "асуусан"]),
    "speak": (["konuş"], ["gapir", "gaplash"], ["сөйле"], ["ярь", "ярих"]),
    "help": (["yardım"], ["yordam"], ["көмек"], [r"\bтус\b"]),
    "meet": (["buluş"], ["uchrash"], ["кездес"], ["уулза"]),
    "get acquainted": (["tanış"], ["tanish"], ["таныс"], ["танилц"]),
    "go": (["gid", "git"], ["ketyap", "boraman", "bormoq"], [r"\bбара\b", "барамын", "бару"], ["явж", "явдаг", "явах"]),
    "come / arrive": (["geldim", "gelmek", r"\bgel\b"], ["keldim", "kelmoq", r"\bkel\b"], ["келдім", "келу", r"\bкел\b"], ["ирлээ", "ирсэн", "ирэх", "ирээрэй"]),
    "go out / exit": ([r"çık(t|ıp|mak)"], [r"chiq(d|ib|moq|ish)"], [r"шы(қт|ғып|ғу)"], [r"\bгар(сан|аад|ах|лаа)\b"]),
    "eat": (["yedi", "yeme", "yiyece"], ["yegan", "yedik", "yeyish", "yeyman", "yeydigan"], ["жеді", "жеу", "жеген", "жеймін", "жейтін"], ["идс", "идэх", "иднэ"]),
    "drink": (["içmek", "içerim", "içece"], ["ichgim", "ichaman", "ichadigan"], ["ішкім", "ішемін", "ішетін"], ["уумаар", "уудаг", r"\bуух\b"]),
    "love / like": (["sev"], ["yaxshi koʻr"], ["жақсы көр"], ["дуртай"]),
    "know": (["bilmiyor"], ["bilmay"], ["білмей"], ["мэдэх"]),
    "hear": (["duyd"], ["eshit"], ["есті"], ["сонс"]),
    "feel": (["hisset"], ["his qil"], ["сезін"], ["бие муу"]),
    "separate / distinguish": (["ayır"], ["ajrat"], [r"айыр(у|ды|ып|а)\b", "ажырат"], [r"ялга(х|ж|сан)"]),
    "work": ([r"(?<!ya )(?<!ye )çalış"], ["ishla"], ["жұмыс"], ["ажил"]),
    "sleep": (["uyu"], ["uxla", "uxlo"], ["ұйықта"], ["унт"]),
    'rain (verb, "fall")': (["yağıyor"], ["yogʻyap"], ["жауып"], ["бороо орж", "цас орж", "цас бас орж"]),
    # Nouns
    "language": ([r"\bdil\b", "türkçe"], [r"\btil", "oʻzbekcha"], ["тіл"], ["хэл"]),
    "verb": (["fiil"], ["feʼl"], ["етістік"], ["үйл үг"]),
    "water": ([r"\bsu\b", "suyun"], ["suv"], [r"\bсу\b"], [r"\bус\b"]),
    "tea": (["çay"], ["choy"], ["шай"], ["цай"]),
    "food / meal": ([r"\byemek\b"], ["ovqat"], ["тамақ"], ["хоол"]),
    "weather": ([r"hava(?! gir)"], [r"havo(?! kir)"], ["ауа райы", r"\bкүн\b"], ["тэнгэр", "цаг агаар"]),
    "rain": (["yağmur"], ["yomgʻir"], ["жаңбыр"], ["бороо"]),
    "TV": ([r"\btv\b"], ["televizor"], ["теледидар"], ["зурагт"]),
    "restaurant": (["restoran"], ["restoran"], ["мейрамхана"], ["зоогийн", "ресторан"]),
    "toilet": (["tuvalet"], ["hojatxona"], ["дәретхана"], ["жорлон", "00"]),
    "friend": (["arkadaş"], ["doʻst"], [r"\bдос"], ["найз"]),
    "situation / case": (["durum"], ["holat", "holda"], ["жағдай"], ["тохиолдол"]),
    "example(s)": (["örnek", "mesela"], ["misol", "masalan"], ["мысал"], ["жишээ"]),
    "difference": ([r"\bfark\b"], [r"\bfarq\b"], ["айырмашылық"], ["ялгаа"]),
    "question": ([r"\bsoru(?!n)", "sorum"], ["savol"], ["сұрақ", "сұрағым бар"], ["асуулт"]),
    "problem": (["sorun"], ["muammo"], ["мәселе"], ["асуудал"]),
    "practice": (["pratik"], ["mashq"], ["жаттығу"], ["дасгал"]),
    "thing": (["şey"], ["narsa"], ["нәрсе"], ["зүйл", "нэг юм"]),
    "word": (["kelime"], ["soʻz"], ["сөз"], [r"\bүг\b", "үгс", "үгнүүд"]),
    "health": (["sağlı"], ["sogʻliq", "sogʻligʻ"], ["денсаулық", "денсаулығ"], ["эрүүл"]),
    "money": (["para"], [r"\bpul"], ["ақша"], ["мөнгө"]),
    "job / work (noun)": ([r"\biş\b"], [r"\bish\b"], ["жұмыс"], [r"\bажил\b"]),
    # Adjectives
    "cold": (["soğuk"], ["sovuq"], ["суық"], ["хүйтэн"]),
    "hot": (["sıcak"], ["issiq"], ["ыстық"], ["халуун"]),
    "good": ([r"\biyi"], [r"yaxshi(?! koʻr)"], [r"жақсы(?! көр)"], ["сайн"]),
    "bad": (["kötü"], ["yomon"], ["жаман"], [r"\bмуу\b"]),
    "harmful": (["zararlı"], ["zararli"], ["зиян"], ["хортой"]),
    "different": (["farklı"], ["farqli"], ["өзгеше"], ["ялгаатай"]),
    "other / another": (["başka"], ["boshqa"], ["басқа"], [r"\bөөр\b"]),
    "new": (["yeni"], ["yangi"], ["жаңа"], ["шинэ"]),
    "difficult": ([r"\bzor\b"], ["qiyin"], ["қиын"], ["хэцүү"]),
    "such (+ noun)": (["böyle bir", r"öyle \w+ bir"], ["bunday holat", r"(bunday|shunday) \w+ odam"], ["мұндай", "сондай"], [r"\bийм\b"]),
    # Others
    "I / we": ([r"\bben\b", r"\bbiz\b"], [r"\bmen\b", r"\bbiz\b"], [r"\bмен\b", r"\bбіз\b"], [r"\bби\b", r"\bбид\b"]),
    "you (informal)": ([r"\bsen\b"], [r"\bsen\b"], [r"\bсен\b"], [r"\bчи\b"]),
    "now": (["şimdi"], ["hozir"], ["қазір"], ["одоо"]),
    "yesterday": (["dün"], ["kecha"], ["кеше"], ["өчигдөр"]),
    "today": (["bugün"], ["bugun"], ["бүгін"], ["өнөөдөр"]),
    "inside": ([r"\biçi"], [r"\bichi"], [r"\bіші"], ["дотор"]),
    "outside": (["dışın", "dışarı"], ["tashqari"], ["сырт"], ["гадаа", "гадна"]),
    "before": (["önce"], ["oldin"], ["алдында", "бұрын"], ["өмнө"]),
    "after": (["sonra"], ["keyin", "soʻng"], ["кейін", r"\bсоң"], ["дараа"]),
    "tomorrow": (["yarın"], ["ertaga"], ["ертең"], ["маргааш"]),
    "again": (["tekrar"], [r"\byana\b"], ["тағы"], ["дахиад"]),
    "always": (["her zaman"], ["doim"], ["әрқашан"], ["үргэлж"]),
    "never": ([r"\bhiç"], ["hech"], ["ешқашан"], ["хэзээ ч"]),
    "very": ([r"çok(?! dil| yeni)"], ["juda"], ["өте"], ["маш"]),
    "many / a lot of": (["birçok", "çok yeni", "çok dil"], ["koʻp"], ["көп"], ["олон"]),
    "also": ([r"\bde\b", r"\bda\b"], [r"\bham\b"], [r"\bда\b", r"\bде\b"], [r"\bбас\b"]),
    "and": ([r"\bve\b"], [r"\bva\b"], ["және"], [r"\bба\b"]),
    "but": ([r"\bama\b", "fakat"], ["lekin", "ammo"], ["бірақ"], ["гэхдээ", "харин"]),
    "why": (["neden"], [r"\bnega\b", "nima uchun"], ["неге"], ["яагаад"]),
    "because": (["çünkü", "olduğu için"], ["chunki", "gani uchun"], ["өйткені", "ғандықтан"], ["учраас", "болохоор"]),
    "need to / must": (["lazım", "gerek"], ["kerak"], ["керек"], ["хэрэгтэй", "ёстой"]),
    "just": (["sadece"], ["shunchaki"], ["жай ғана"], ["зүгээр л"]),
    "something": (["bir şey"], ["biror narsa"], ["бір нәрсе"], ["ямар нэг"]),
    "this way (+ verb)": ([r"\bböyle(?! bir)"], [r"bunday(?! holat)"], ["бұлай"], ["ингэ"]),
    "that way (+ verb)": ([r"\böyle"], ["shunday"], [r"\bсолай", r"\bолай"], ["тэгж"]),
    "don't": (["yapma!"], ["qilma!"], ["істеме"], ["битгий"]),
    "there is / isn't": ([r"\bvar\b", r"\byok\b", "varsa"], [r"\bbor", "yoʻq"], [r"\bбар\b", "жоқ"], ["байхгүй", "байгаа"]),
    "in any case": (["her durumda"], ["har holda"], ["кез келген"], ["ямар ч тохиолдолд"]),
    "get in (a vehicle)": ([r"\bbin(ip|mek|di)"], ["oʻtirib", "oʻtirmoq", r"\bmin"], ["отырып", "міну"], ["суугаад", "суух"]),
    "buy / take": ([r"\bal(ıp|dım|dın|mak|ırım)\b"], [r"\bol(ib|dim|ding|moq)\b"], [r"\bал(ып|дым|дың|у)\b"], ["авах", "аваад", "авсан"]),
    "think": (["düşün"], ["oʻyla"], ["ойла"], ["бодо", "бодсон"]),
    "say": ([r"\bde(di|mek|dim)\b", "söyle"], [r"\bdedi\b", "ayt"], [r"\bдеді\b", "айт"], ["хэлсэн", "хэлэх", "хэлнэ"]),
    "taxi": (["taksi"], ["taksi"], ["такси"], ["такси"]),
    "driver": (["şoför"], ["haydovchi", "shofyor"], ["жүргізуші"], ["жолооч"]),
    "shop / store": (["dükkân", "dükkan"], ["doʻkon"], ["дүкен"], ["дэлгүүр"]),
    "strange / weird": (["acayip", "garip", "tuhaf"], ["gʻalati"], ["оғаш", "біртүрлі"], ["хачин"]),
    "really / seriously": (["gerçekten"], ["rostdan", "haqiqatan"], ["шынымен"], ["үнэхээр"]),
    "what": ([r"\bne\b"], [r"\bnima\b"], [r"\bне\b"], [r"\bюу\b(?!\?)"]),
    "he / she": ([r"\bo\b(?! (kadar|yüzden))"], [r"\bu\b"], [r"\bол\b"], [r"\bтэр\b"]),
    "Sunday": (["pazar"], ["yakshanba"], ["жексенбі"], ["ням"]),
    "client / customer": (["müşteri"], ["mijoz"], ["клиент"], ["үйлчлүүлэгч", "клиент"]),
    "morning": (["sabah"], ["ertalab"], [r"\bтаң"], ["өглөө"]),
    "urgent": (["acil"], ["shoshilinch"], ["шұғыл"], ["яаралтай"]),
    "normally / usually": (["normalde", "genelde"], ["odatda"], ["әдетте"], ["ер нь", "ихэвчлэн"]),
    "suddenly": (["aniden"], ["toʻsatdan", "birdan"], ["кенеттен"], ["гэнэт"]),
    "until (by)": ([r"(?<!\bn)(a|e) kadar"], ["gacha"], ["дейін"], ["хүртэл"]),
    "since (from … on)": ([r"\bberi\b"], [r"\bberi\b"], ["бері"], ["хойш"]),
    "so / therefore": (["o yüzden"], ["shuning uchun"], ["сондықтан"], ["тиймээс"]),
    "our": (["bizim", r"imiz\b"], ["bizning", r"imiz\b"], ["біздің", r"іміз\b"], ["манай"]),
    "big": (["büyük"], ["katta"], ["үлкен"], [r"\bтом\b", "их ялгаа"]),
    "between": (["arasında"], ["orasida", "oʻrtasida"], ["арасында"], ["хооронд"]),
    "this / that": ([r"\bbu\b", r"\bşu\b", "bunun", "şunun"], [r"\bbu\b", r"\bshu\b"], [r"\bбұл\b", r"\bмына", r"\bана(ның|у)"], [r"\bэнэ\b", r"\bтэр\b"]),
    "leave / go away": (["ayrıl"], [r"\bket(moq|di|dim|aman|adi)\b"], [r"\bкет(у|ті|тім|емін|іп)\b"], ["явчих"]),
    "what kind (of) / which": ([r"\bnasıl"], ["qanday"], ["қандай"], [r"\bямар\b(?! ч| нэг)"]),
    "person": (["insan", r"\badam", "kişi"], [r"\bodam", "inson"], [r"\bадам", r"\bкісі"], [r"\bхүн"]),
    "nothing (+ neg.)": (["hiçbir şey"], ["hech narsa"], ["ештеңе"], ["юу ч"]),
    "one": ([r"\bbir\b"], [r"\bbir\b", "bitta"], [r"\bбір\b"], [r"\bнэг\b"]),
    "two": ([r"\biki\b"], ["ikki"], [r"\bекі\b"], ["хоёр"]),
    "useful / good for": (["faydalı", "yararlı"], ["foydali"], ["пайдалы"], ["ашигтай", "тустай"]),
    "important": (["önemli"], ["muhim"], ["маңызды"], ["чухал"]),
    "meeting": (["toplantı"], ["uchrashuv", "majlis"], [r"кездесу(ім|лер|ге бар)?\b(?! бара)", "жиналыс"], ["уулзалт"]),
    "in my opinion / I think": (["bence"], ["menimcha"], ["меніңше"], ["миний бодлоор", "гэж бодож байна"]),
    "live (reside)": (["yaşı", "yaşa"], ["yasha"], ["тұрады", "тұратын", "өмір сүр"], ["амьдар"]),
    "mother": (["anne"], [r"\bona(m|si)?\b"], [r"\bана(м|сы)\b"], [r"\bээж"]),
    "house / home": ([r"\bev(de|i|im)?\b"], [r"\buy(da|i|im)?\b"], [r"\bүй(де|і|ім)?\b"], ["байшин", r"\bгэр(?! бүл)"]),
    "city": (["şehir", "şehr"], ["shahar"], [r"\bқала(ға|да|ның|сы)?\b"], [r"\bхот(ын|од)?\b"]),
    "small": (["küçük"], ["kichik", "kichkina"], ["кішкентай", "шағын"], ["жижиг"]),
    "old (things)": (["eski"], ["eski"], ["ескі"], ["хуучин", "хөгшин"]),
    "warm": ([r"\bılık"], ["iliq"], ["жылы"], ["дулаан"]),
    "near": (["yakın"], ["yaqin", "yonida"], ["жақын", "жанында"], ["ойролцоо"]),
    "thank you": (["teşekkür", "sağ ol"], ["rahmat"], ["рахмет"], ["баярлалаа"]),
    "sell": ([r"sat(ıl|ıyor|mak|tı)"], [r"sot(il|ish|yap|moq|di)"], [r"сат(ыл|у\b|ты|ып жатыр)"], [r"зар(агд|ж|ах|сан)"]),
    "look / seem": (["görün"], ["koʻrin"], ["көрін"], ["харагд"]),
    "delicious": (["lezzetli"], ["mazali", "lazzatli"], ["дәмді"], ["амттай"]),
    "hungry": (["acık", r"\baçım\b"], [r"\boch\b", "ochgan"], [r"\bаш(қан|ты|пын)"], ["өлс"]),
    "open": ([r"\baç(tı|ıyor|mak|ma|ama|ar|ıp)"], [r"\boch(di|yap|moq|ib|ish|a ol)"], [r"\bаш(ып|у\b|уға|а ал|ады|тым)"], [r"\bнээ(х|сэн|ж|лээ|гээд)"]),
    "close": (["kapat"], [r"\byop(a|di|yap|moq|ib)"], [r"\bжа(ба|бу|пты|бады|бып)", "есікті жауып"], [r"\bхаа(х|сан|ж|лаа)"]),
    "wait": (["bekle"], [r"\bkut"], ["күт"], ["хүлээ"]),
    "family": ([r"\baile"], ["oila"], ["отбасы"], ["гэр бүл"]),
    "father": ([r"\bbaba"], [r"\bota(m|si)?\b"], ["әке"], [r"\bаав"]),
    "child": (["çocu"], [r"\bbola"], [r"\bбала"], ["хүүхэд", "хүүхд"]),
    "tired": (["yorgun", "yoruldu"], ["charcha", "horgʻin"], ["шарша"], ["ядар"]),
    "be late": (["geç kal"], [r"kech (qol|kel)"], ["кешік", "кеш кел"], ["оройт"]),
    "hour": ([r"\bsaat"], [r"\bsoat"], ["сағат"], [r"\bцаг\b(?! агаар)"]),
    "here": (["burada", "buraya"], ["bu yerda", "shu yerda"], ["осында", "мұнда"], [r"\bэнд\b"]),
    "door": ([r"\bkapı"], ["eshik"], ["есік"], ["хаалга"]),
    "air": (["hava gir"], ["havo kir"], [r"\bауа\b(?! райы)"], [r"(?<!цаг )агаар"]),
    "enter / come in": ([r"\bgir(iyor|di|mek|er)"], [r"\bkir(yap|di|moq|adi|ib|ish)"], [r"\bкір(іп|у\b|еді|ді)"], ["агаар орж", r"\bорох\b", r"\bорлоо\b"]),
    "window": (["pencere"], ["deraza"], ["терезе"], ["цонх"]),
    "try": ([r"(a|e)ya çalış"], ["harakat qil", r"\burin"], ["тырыс"], ["оролд"]),
    "snow": ([r"\bkar\b"], [r"\bqor\b"], [r"\bқар\b"], [r"\bцас"]),
    "see": ([r"\bgör(?!ün)"], [r"koʻr(gim|dim|di)\b"], ["көргім", "көрдім"], ["хармаар", "харах", "харсан"]),
    "show": (["göster"], ["koʻrsat"], ["көрсет"], ["харуул", "үзүүл"]),
    "clothes": (["kıyafet", "giysi"], ["kiyim"], ["киім"], ["хувц"]),
    "same": ([r"\baynı"], ["bir xil", "xuddi oʻsha", "avvalgidek"], ["бірдей", "дәл сол", "бұрынғыдай"], ["адилхан", "яг тэр", "хэвээр"]),
    "stupid / dumb": (["aptal", "saçma"], ["ahmoq"], ["ақымақ"], ["тэнэг"]),
    "late (adv.)": ([r"\bgeç\b(?! kal)"], [r"\bkech\b(?! (qol|kel))"], [r"\bкеш\b(?! кел)"], [r"\bорой\b"]),
    "pay attention / be careful": (["dikkat"], ["diqqat", "ehtiyot"], ["абай бол", "назар аудар"], ["анхаар"]),
    "life": (["hayat"], ["hayot"], ["өмір"], ["амьдрал"]),
    "who": ([r"\bkim(?!bap)"], [r"\bkim\b"], [r"\bкім"], [r"\bхэн"]),
    "thirsty": (["susad", "susamış"], ["chanqa", "suvsa"], ["шөлде"], ["цанга"]),
    "long": (["uzun"], ["uzun"], ["ұзын"], [r"\bурт\b"]),
    "short": (["kısa"], ["kalta", "qisqa"], ["қысқа"], ["богино"]),
    "banana": ([r"\bmuz\b"], ["banan"], ["банан"], ["гадил", "банана"]),
    "where (from)": (["nere"], ["qayer"], ["қайда"], ["хаана"]),
    "want": (["iste"], ["xohla", r"\bista(yman|di|ydi|mayman)"], ["қалаймын", "қалады", "қалау"], ["хүс", "болмоор"]),
    "read": ([r"\boku(ma|yor|du|r)"], [r"oʻqi(sh|di|yman|ydi|gan)"], [r"\bоқ(у|и|ы)"], ["унш"]),
    "smart": (["zeki", "akıllı"], ["aqlli"], ["ақылды"], ["ухаантай", "ухаалаг"]),
    "even (…)": (["bile"], ["hatto"], ["тіпті"], ["харж ч"]),
    "reason": (["sebep", "nedeni"], ["sabab"], ["себеп"], ["шалтгаан"]),
    "wake up": (["uyan"], ["uygʻon"], ["оян"], [r"сэр(ээд|сэн|эх|лээ)"]),
    "wash oneself / shower": (["yıkan", "duş al"], ["yuvin", "yuvind"], ["жуын"], ["шүршүүр", r"(гараа|нүүрээ|биеэ) угаа"]),
    "cook / prepare": (["pişir", "hazırla"], ["pishir", "tayyorla"], ["пісір", "әзірле"], ["чана", "бэлд"]),
    "rest": (["dinlen"], ["dam ol"], ["демал"], ["амра"]),
    "forget": (["unut"], ["unut"], ["ұмыт"], ["март"]),
    "fast / quick": (["hızlı"], [r"\btez"], [r"\bтез\b"], ["хурдан"]),
    "busy": (["meşgul"], [r"\bband\b"], ["бос емес", "босама"], ["завгүй"]),
    "boring": (["sıkıcı"], ["zerikarli"], ["іш пыстыр", "қызықсыз"], ["уйтгар"]),
    "breakfast": (["kahvaltı"], ["nonushta"], ["таңғы ас"], ["өглөөний цай"]),
    "early": (["erken"], [r"\berta\b"], [r"\bерте\b"], [r"\bэрт\b"]),
    "remain / be left": ([r"\bkal(dı|ıyor|mak)\b"], [r"(?<!sovib )\bqol(di|yapti|moq|ish)\b"], [r"(?<!суып )\bқал(ды|у)\b"], ["үлд"]),
    "apple": (["elma"], [r"\bolma\b"], [r"\bалма\b"], [r"\bалим"]),
    "how": ([r"\bnasıl\b(?! bir)"], ["qanday qil"], [r"\bқалай\b"], ["яаж"]),
    "how much / how many": ([r"\bne kadar", r"\bkaç\b"], ["qancha", "nechta", r"\bnecha\b"], ["қанша", r"\bнеше\b"], [r"\bхэд"]),
    "protect / preserve": (["koru"], ["saqla", "himoya"], ["сақта", "қорға"], ["хадгал", "хамгаал"]),
    "tradition": (["gelenek", "geleneğ"], ["anʼana"], ["дәстүр"], ["уламжлал"]),
    "politics": (["siyaset", "politika"], ["siyosat"], ["саясат"], ["улс төр"]),
    "economy": (["ekonomi", "iktisa"], ["iqtisod"], ["экономика"], ["эдийн засаг"]),
    "society / social": (["toplum", "sosyal"], ["jamiyat", "ijtimoiy"], ["қоғам", "әлеуметтік"], ["нийгэм", "нийгм"]),
    "culture": (["kültür"], ["madaniyat"], ["мәдениет"], ["соёл"]),
    "change (intr.)": ([r"değiş(?!tir)"], [r"oʻzgar(?!t)"], [r"өзгер(?!т)"], ["өөрчлөгд"]),
    "change sth (tr.)": (["değiştir"], ["oʻzgartir"], ["өзгерт"], ["өөрчил", r"өөрчлөх\b"]),
    "(one's) own / self": ([r"\bkendi"], [r"\boʻz(im|imni|i|ing)?\b"], [r"\bөз(ім|імді|і|ің)?\b"], ["өөрийн"]),
    "result / consequence": (["sonuç"], ["natija", "oqibat"], ["нәтиже", "салдар"], ["үр дүн", "үр дагавар"]),
    "relationship / connection": (["ilişki"], ["aloqa", "bogʻliq"], ["байланыс"], ["холбоо"]),
    "memorize": (["ezber"], ["yodla", "yod ol"], ["жатта"], ["цээжл", "цээжил"]),
    "free / available": (["müsait", r"\bboş\b"], [r"\bboʻsh"], [r"\bбос\b(?! емес)", r"\bбоссың"], ["завтай", "чөлөөтэй"]),
    "interesting": (["ilginç", "enteresan"], ["qiziqarli"], ["қызықты"], ["сонирхолтой"]),
    "a little": ([r"\bbiraz\b"], [r"\bbiroz\b"], [r"\bсәл\b", "аздап", r"\bбіраз\b"], ["жаахан"]),
    "call (phone)": ([r"\bara(rım|yayım|mak|dım|yacağım)\b"], ["qoʻngʻiroq"], ["қоңырау"], ["залга", "утасд"]),
    "book": (["kitap", "kitab"], ["kitob"], ["кітап"], [r"\bном"]),
    "hit": (["vur"], [r"\bur(moq|di|ib|adi|ish)\b"], [r"\bұр(у|ды|ып)"], ["цохи"]),
    "break": ([r"\bkır(mak|dı|ıl|dım)"], ["sindir", r"\bsin(di|gan)\b"], ["сындыр", r"\bсын(ды|ған)\b"], ["эвд", "хугал"]),
    "forbidden": (["yasak"], ["taqiqla", r"man etil"], ["тыйым"], ["хорио", "хоригл"]),
    "wash (sth)": ([r"yıka(?!n)"], [r"\byuv(?!in)"], [r"\bжу(у|ды|ып|амын)\b"], [r"\bугаа"]),
    "dirty": (["kirli"], ["iflos", r"\bkir\b"], [r"\bлас\b", r"\bкір\b"], ["бохир"]),
    "adjective": (["sıfat"], ["sifat"], ["сын есім"], ["тэмдэг нэр"]),
    "noun": ([r"\bisim\b"], [r"\bot \(", r"\bot\b(?= va| \|)"], ["зат есім"], ["нэр үг"]),
    "hand": ([r"\bel(ler)?(in|im|i)\b", r"\bellerini\b"], ["qoʻl"], [r"\bқол(ың|ым|ды|ыңды|ымды)\b"], [r"\bгар(аа|ын|ыг)\b"]),
    "understand": ([r"\banla"], ["tushun"], ["түсін"], ["ойлго", "ойлгож"]),
    "world": (["dünya"], ["dunyo"], ["дүние", "әлем"], ["дэлхий", "ертөнц"]),
    "limit": (["sınır"], ["chegara", "cheklan"], [r"\bшег(і|ім)\b", r"\bшек\b"], ["хязгаар"]),
    "resource": (["kaynak"], ["resurs"], ["ресурс"], [r"\bнөөц"]),
    "so (this) much": (["bu kadar", "o kadar"], [r"\b(bun|shun)cha(lik)?\b"], ["сонша", "мұнша"], ["ийм их", "ингэж оройт"]),
}


def cells(line):
    return [c.strip() for c in line.strip().strip("|").split("|")]


def main(path):
    text = open(path, encoding="utf-8").read()
    # drop any previous practice block so it isn't counted as vocabulary
    text = re.sub(r"### 🔻 Practice next.*?\n(?=### ⚠️)", "", text, flags=re.S)
    lines = text.split("\n")

    # 1. collect practice sentences (section 1 table rows)
    sents = []
    in_s1 = False
    for l in lines:
        if l.startswith("## 1."):
            in_s1 = True
            continue
        if in_s1 and l.startswith("## "):
            break
        if in_s1 and l.startswith("| ") and not l.startswith("| English") and not l.startswith("|---"):
            c = cells(l)
            if len(c) >= 5:
                sents.append([x.lower() for x in c[1:5]])

    def count(key):
        stems = STEMS.get(key)
        if stems is None:
            return None
        n = 0
        for row in sents:
            if any(re.search(p, row[i]) for i in range(4) for p in stems[i]):
                n += 1
        return n

    # 2. rewrite vocab tables (rows sorted by frequency, most -> least)
    out, in_s2, low, pending = [], False, [], []

    def flush():
        pending.sort(key=lambda r: -r[0])  # stable: ties keep their order
        out.extend(r[1] for r in pending)
        pending.clear()

    for l in lines:
        if l.startswith("## 2."):
            in_s2 = True
        elif in_s2 and l.startswith("### ⚠️"):
            in_s2 = False
        if in_s2 and l.startswith("|"):
            c = cells(l)
            if c[0] == "" and "🇹🇷" in l:  # header
                c = c[:5] + ["#"]
            elif re.fullmatch(r"-+", c[0]):  # separator
                c = ["---"] * 6
            else:
                key = c[0]
                n = count(key)
                c = c[:5] + ["?" if n is None else str(n)]
                if n is not None and n <= 1:
                    low.append((n, key, c[1], c[2], c[3], c[4]))
                l = ("| " + " | ".join(c) + " |").replace("|  |", "| |")
                pending.append((-1 if n is None else n, l))
                continue
            l = "| " + " | ".join(c) + " |"
            l = l.replace("|  |", "| |")
        else:
            flush()
        out.append(l)
    flush()
    text = "\n".join(out)

    # 3. low-frequency practice list
    low.sort()
    zero = [r for r in low if r[0] == 0]
    one = sorted({r[1] for r in low if r[0] == 1})
    block = ["### 🔻 Practice next",
             "**Never used yet (0):**",
             "| | 🇹🇷 | 🇺🇿 | 🇰🇿 | 🇲🇳 |", "|---|---|---|---|---|"]
    block += [f"| {k} | {a} | {b} | {c} | {d} |" for n, k, a, b, c, d in zero]
    block += ["", "**Used only once (1):** " + " · ".join(one)]
    block = "\n".join(block) + "\n"
    text = text.replace("\n### ⚠️ Traps", "\n" + block + "\n### ⚠️ Traps", 1)

    note = "*# = number of practice sentences (section 1) that use the word*\n"
    if note not in text:
        text = re.sub(r"(## 2\. Vocabulary \(\d+\)\n)", r"\1" + note, text, count=1)

    open(path, "w", encoding="utf-8").write(text)
    print(f"{len(sents)} sentences, {len(low)} low-frequency words")


if __name__ == "__main__":
    main(sys.argv[1])
