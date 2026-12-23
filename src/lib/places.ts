const raw = `Toshkent shahri:Bektemir,Chilonzor,Mirobod,Mirzo Ulug‘bek,Olmazor,Sergeli,Shayxontohur,Uchtepa,Yakkasaroy,Yashnobod,Yunusobod,Yangihayot
Toshkent viloyati:Nurafshon,Angren,Bekobod,Bo‘ka,Bo‘stonliq,Chinoz,Chirchiq,Ohangaron,Olmaliq,Oqqo‘rg‘on,O‘rta Chirchiq,Parkent,Piskent,Qibray,Quyi Chirchiq,Yangiyo‘l,Yuqori Chirchiq,Zangiota
Andijon:Andijon,Asaka,Baliqchi,Bo‘z,Buloqboshi,Izboskan,Jalaquduq,Marhamat,Oltinko‘l,Paxtaobod,Qo‘rg‘ontepa,Shahrixon,Ulug‘nor,Xo‘jaobod,Xonobod
Buxoro:Buxoro,Kogon,G‘ijduvon,Jondor,Olot,Peshku,Qorako‘l,Qorovulbozor,Romitan,Shofirkon,Vobkent
Farg‘ona:Farg‘ona,Qo‘qon,Marg‘ilon,Quvasoy,Beshariq,Bog‘dod,Buvayda,Dang‘ara,Furqat,Oltiariq,Qo‘shtepa,Quva,Rishton,So‘x,Toshloq,Uchko‘prik,Yozyovon
Jizzax:Jizzax,Arnasoy,Baxmal,Do‘stlik,Forish,G‘allaorol,Mirzacho‘l,Paxtakor,Yangiobod,Zafarobod,Zarbdor,Zomin
Xorazm:Urganch,Xiva,Bog‘ot,Gurlan,Hazorasp,Qo‘shko‘pir,Shovot,Tuproqqal’a,Xonqa,Yangiariq,Yangibozor
Namangan:Namangan,Chortoq,Chust,Kosonsoy,Mingbuloq,Norin,Pop,To‘raqo‘rg‘on,Uchqo‘rg‘on,Uychi,Yangiqo‘rg‘on
Navoiy:Navoiy,Zarafshon,Karmana,Konimex,Navbahor,Nurota,Qiziltepa,Tomdi,Uchquduq,Xatirchi
Qashqadaryo:Qarshi,Shahrisabz,Chiroqchi,Dehqonobod,G‘uzor,Kasbi,Kitob,Koson,Mirishkor,Muborak,Nishon,Qamashi,Yakkabog‘
Qoraqalpog‘iston:Nukus,Amudaryo,Beruniy,Chimboy,Ellikqal’a,Kegeyli,Mo‘ynoq,Qonliko‘l,Qo‘ng‘irot,Qorao‘zak,Shumanay,Taxtako‘pir,To‘rtko‘l,Xo‘jayli
Samarqand:Samarqand,Kattaqo‘rg‘on,Bulung‘ur,Ishtixon,Jomboy,Narpay,Nurobod,Oqdaryo,Pastdarg‘om,Paxtachi,Payariq,Qo‘shrabot,Toyloq,Urgut
Sirdaryo:Guliston,Yangiyer,Shirin,Boyovut,Mirzaobod,Oqoltin,Sardoba,Sayxunobod,Sirdaryo,Xovos
Surxondaryo:Termiz,Angor,Bandixon,Boysun,Denov,Jarqo‘rg‘on,Muzrabot,Oltinsoy,Qiziriq,Qumqo‘rg‘on,Sariosiyo,Sherobod,Sho‘rchi,Uzun`;
export const regions: Record<string, string[]> = Object.fromEntries(raw.split("\n").map((l) => { const [r, d] = l.split(":"); return [r, d.split(",")]; }));
export const categories = ["Go‘zallik saloni", "Sartaroshxona", "Stomatologiya", "Tibbiyot markazi", "Avtoservis", "Avtotuning", "Avtoyuvish", "Ta’mirlash xizmati", "Massaj va SPA", "Sport va fitnes", "Boshqa"];
