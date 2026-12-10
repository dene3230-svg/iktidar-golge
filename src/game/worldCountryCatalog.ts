import { worldToLonLat } from './mapEngine';
import type { WorldCountryShape } from './worldGeometry';
import type { CountryData } from '../types/game';

/**
 * Compact canonical metadata row for every sovereign/playable territory on the 50m world map:
 * [iso3, iso2, turkishName, region, capitalName, popMillions, gdpBillions, landlocked, regimeType, leaderName, leaderTitle]
 */
export type CompactCountryMeta = readonly [
  iso3: string,
  iso2: string,
  name: string,
  region: string,
  capital: string,
  popM: number,
  gdpB: number,
  landlocked: boolean,
  regimeType: string,
  leaderName: string,
  leaderTitle: string,
];

/** Strict set of landlocked nations where Shipyard construction is permanently locked */
export const LANDLOCKED_ISO3: ReadonlySet<string> = new Set([
  'KAZ', 'CHE', 'HUN', 'AFG', 'ETH', 'AUT', 'CZE', 'SVK', 'SRB', 'MKD',
  'BLR', 'MDA', 'LUX', 'ARM', 'UZB', 'TKM', 'KGZ', 'TJK', 'MNG', 'NPL',
  'BTN', 'LAO', 'PRY', 'BOL', 'UGA', 'RWA', 'BDI', 'MWI', 'ZMB', 'ZWE',
  'BWA', 'MLI', 'NER', 'TCD', 'BFA', 'CAF', 'SSD', 'SWZ', 'LSO', 'AND',
  'SMR', 'LIE', 'VAT', 'XKX',
]);

/** Priority 27 major & strategic nations highlighted at top of Lobby & filters */
export const MAJOR_POWER_IDS: ReadonlySet<string> = new Set([
  'TUR', 'USA', 'RUS', 'CHN', 'DEU', 'FRA', 'GBR', 'ITA', 'ESP', 'IRN',
  'ISR', 'SAU', 'EGY', 'AZE', 'KAZ', 'PAK', 'IND', 'JPN', 'KOR', 'BRA',
  'UKR', 'GRC', 'POL', 'CAN', 'AUS', 'TWN', 'CHE',
]);

export const ISO_NUMERIC_CATALOG: Record<string, CompactCountryMeta> = {
  // === MAJOR & STRATEGIC POWERS (27) ===
  '792': ['TUR', 'tr', 'Türkiye', 'Avrasya', 'Ankara', 86.1, 1520, false, 'Başkanlık Sistemi', 'Recep Tayyip Erdoğan', 'Cumhurbaşkanı'],
  '840': ['USA', 'us', 'ABD', 'Kuzey Amerika', 'Washington', 342.0, 29900, false, 'Federal Başkanlık Cumhuriyeti', 'Donald Trump', 'Başkan'],
  '643': ['RUS', 'ru', 'Rusya', 'Avrasya', 'Moskova', 143.5, 2240, false, 'Yarı Başkanlık Federal Cumhuriyeti', 'Vladimir Putin', 'Devlet Başkanı'],
  '156': ['CHN', 'cn', 'Çin', 'Doğu Asya', 'Pekin', 1408.0, 19400, false, 'Tek Parti Sosyalist Cumhuriyeti', 'Şi Cinping', 'Devlet Başkanı'],
  '276': ['DEU', 'de', 'Almanya', 'Avrupa', 'Berlin', 84.4, 4740, false, 'Federal Parlamenter Cumhuriyet', 'Friedrich Merz', 'Şansölye'],
  '250': ['FRA', 'fr', 'Fransa', 'Avrupa', 'Paris', 68.4, 3210, false, 'Yarı Başkanlık Cumhuriyeti', 'Emmanuel Macron', 'Cumhurbaşkanı'],
  '826': ['GBR', 'gb', 'Birleşik Krallık', 'Avrupa', 'Londra', 68.9, 3730, false, 'Anayasal Monarşi', 'Keir Starmer', 'Başbakan'],
  '380': ['ITA', 'it', 'İtalya', 'Avrupa', 'Roma', 58.9, 2420, false, 'Parlamenter Cumhuriyet', 'Giorgia Meloni', 'Başbakan'],
  '724': ['ESP', 'es', 'İspanya', 'Avrupa', 'Madrid', 48.8, 1790, false, 'Anayasal Monarşi', 'Pedro Sánchez', 'Başbakan'],
  '364': ['IRN', 'ir', 'İran', 'Orta Doğu', 'Tahran', 89.8, 435, false, 'İslam Cumhuriyeti', 'Mesud Pezeşkiyan', 'Cumhurbaşkanı'],
  '376': ['ISR', 'il', 'İsrail', 'Orta Doğu', 'Kudüs', 9.9, 550, false, 'Parlamenter Cumhuriyet', 'Binyamin Netanyahu', 'Başbakan'],
  '682': ['SAU', 'sa', 'Suudi Arabistan', 'Orta Doğu', 'Riyad', 36.9, 1140, false, 'Mutlak Monarşi', 'Muhammed bin Selman', 'Veliaht Prens & Başbakan'],
  '818': ['EGY', 'eg', 'Mısır', 'Kuzey Afrika', 'Kahire', 114.5, 415, false, 'Yarı Başkanlık Cumhuriyeti', 'Abdülfettah es-Sisi', 'Cumhurbaşkanı'],
  '031': ['AZE', 'az', 'Azerbaycan', 'Kafkasya', 'Bakü', 10.2, 82, false, 'Başkanlık Cumhuriyeti', 'İlham Aliyev', 'Cumhurbaşkanı'],
  '398': ['KAZ', 'kz', 'Kazakistan', 'Orta Asya', 'Astana', 20.3, 295, true, 'Başkanlık Cumhuriyeti', 'Kasım Cömert Tokayev', 'Cumhurbaşkanı'],
  '586': ['PAK', 'pk', 'Pakistan', 'Güney Asya', 'İslamabad', 245.0, 395, false, 'Federal Parlamenter Cumhuriyet', 'Şahbaz Şerif', 'Başbakan'],
  '356': ['IND', 'in', 'Hindistan', 'Güney Asya', 'Yeni Delhi', 1442.0, 4190, false, 'Federal Parlamenter Cumhuriyet', 'Narendra Modi', 'Başbakan'],
  '392': ['JPN', 'jp', 'Japonya', 'Doğu Asya', 'Tokyo', 123.5, 4180, false, 'Anayasal Monarşi', 'Şigeru İşiba', 'Başbakan'],
  '410': ['KOR', 'kr', 'Güney Kore', 'Doğu Asya', 'Seul', 51.7, 1910, false, 'Başkanlık Cumhuriyeti', 'Seul Geçici Devlet Başkanlığı', 'Devlet Başkanı'],
  '076': ['BRA', 'br', 'Brezilya', 'Güney Amerika', 'Brasilia', 217.6, 2310, false, 'Federal Başkanlık Cumhuriyeti', 'Luiz Inácio Lula da Silva', 'Devlet Başkanı'],
  '804': ['UKR', 'ua', 'Ukrayna', 'Avrupa', 'Kiev', 36.8, 196, false, 'Yarı Başkanlık Cumhuriyeti', 'Volodimir Zelenski', 'Devlet Başkanı'],
  '300': ['GRC', 'gr', 'Yunanistan', 'Avrupa', 'Atina', 10.3, 260, false, 'Parlamenter Cumhuriyet', 'Kiryakos Miçotakis', 'Başbakan'],
  '616': ['POL', 'pl', 'Polonya', 'Avrupa', 'Varşova', 36.6, 915, false, 'Parlamenter Cumhuriyet', 'Donald Tusk', 'Başbakan'],
  '124': ['CAN', 'ca', 'Kanada', 'Kuzey Amerika', 'Ottawa', 41.2, 2280, false, 'Federal Anayasal Monarşi', 'Mark Carney', 'Başbakan'],
  '036': ['AUS', 'au', 'Avustralya', 'Okyanusya', 'Canberra', 27.1, 1820, false, 'Federal Anayasal Monarşi', 'Anthony Albanese', 'Başbakan'],
  '158': ['TWN', 'tw', 'Tayvan', 'Doğu Asya', 'Taipei', 23.4, 815, false, 'Yarı Başkanlık Cumhuriyeti', 'Lai Ching-te', 'Devlet Başkanı'],
  '756': ['CHE', 'ch', 'İsviçre', 'Avrupa', 'Bern', 9.0, 945, true, 'Federal Konfederasyon', 'Karin Keller-Sutter', 'Konfederasyon Başkanı'],

  // === EUROPE ===
  '528': ['NLD', 'nl', 'Hollanda', 'Avrupa', 'Amsterdam', 18.0, 1210, false, 'Anayasal Monarşi', 'Dick Schoof', 'Başbakan'],
  '056': ['BEL', 'be', 'Belçika', 'Avrupa', 'Brüksel', 11.8, 665, false, 'Federal Anayasal Monarşi', 'Bart De Wever', 'Başbakan'],
  '752': ['SWE', 'se', 'İsveç', 'Avrupa', 'Stockholm', 10.6, 625, false, 'Anayasal Monarşi', 'Ulf Kristersson', 'Başbakan'],
  '578': ['NOR', 'no', 'Norveç', 'Avrupa', 'Oslo', 5.6, 515, false, 'Anayasal Monarşi', 'Jonas Gahr Støre', 'Başbakan'],
  '208': ['DNK', 'dk', 'Danimarka', 'Avrupa', 'Kopenhag', 6.0, 430, false, 'Anayasal Monarşi', 'Mette Frederiksen', 'Başbakan'],
  '246': ['FIN', 'fi', 'Finlandiya', 'Avrupa', 'Helsinki', 5.6, 315, false, 'Parlamenter Cumhuriyet', 'Alexander Stubb', 'Cumhurbaşkanı'],
  '352': ['ISL', 'is', 'İzlanda', 'Avrupa', 'Reykjavik', 0.4, 34, false, 'Parlamenter Cumhuriyet', 'Halla Tómasdóttir', 'Cumhurbaşkanı'],
  '372': ['IRL', 'ie', 'İrlanda', 'Avrupa', 'Dublin', 5.4, 580, false, 'Parlamenter Cumhuriyet', 'Micheál Martin', 'Başbakan'],
  '620': ['PRT', 'pt', 'Portekiz', 'Avrupa', 'Lizbon', 10.6, 310, false, 'Yarı Başkanlık Cumhuriyeti', 'Luís Montenegro', 'Başbakan'],
  '040': ['AUT', 'at', 'Avusturya', 'Avrupa', 'Viyana', 9.2, 540, true, 'Federal Parlamenter Cumhuriyet', 'Christian Stocker', 'Şansölye'],
  '203': ['CZE', 'cz', 'Çekya', 'Avrupa', 'Prag', 10.9, 345, true, 'Parlamenter Cumhuriyet', 'Petr Pavel', 'Cumhurbaşkanı'],
  '348': ['HUN', 'hu', 'Macaristan', 'Avrupa', 'Budapeşte', 9.6, 235, true, 'Parlamenter Cumhuriyet', 'Viktor Orbán', 'Başbakan'],
  '703': ['SVK', 'sk', 'Slovakya', 'Avrupa', 'Bratislava', 5.4, 145, true, 'Parlamenter Cumhuriyet', 'Robert Fico', 'Başbakan'],
  '642': ['ROU', 'ro', 'Romanya', 'Avrupa', 'Bükreş', 19.0, 385, false, 'Yarı Başkanlık Cumhuriyeti', 'Marcel Ciolacu', 'Başbakan'],
  '100': ['BGR', 'bg', 'Bulgaristan', 'Avrupa', 'Sofya', 6.4, 112, false, 'Parlamenter Cumhuriyet', 'Rosen Jelyazkov', 'Başbakan'],
  '688': ['SRB', 'rs', 'Sırbistan', 'Avrupa', 'Belgrad', 6.6, 86, true, 'Parlamenter Cumhuriyet', 'Aleksandar Vučić', 'Cumhurbaşkanı'],
  '191': ['HRV', 'hr', 'Hırvatistan', 'Avrupa', 'Zagreb', 3.9, 92, false, 'Parlamenter Cumhuriyet', 'Andrej Plenković', 'Başbakan'],
  '705': ['SVN', 'si', 'Slovenya', 'Avrupa', 'Ljubljana', 2.1, 74, false, 'Parlamenter Cumhuriyet', 'Robert Golob', 'Başbakan'],
  '070': ['BIH', 'ba', 'Bosna-Hersek', 'Avrupa', 'Saraybosna', 3.2, 29, false, 'Federal Parlamenter Cumhuriyet', 'Denis Bećirović', 'Başkanlık Konseyi'],
  '499': ['MNE', 'me', 'Karadağ', 'Avrupa', 'Podgorica', 0.62, 8.2, false, 'Parlamenter Cumhuriyet', 'Jakov Milatović', 'Cumhurbaşkanı'],
  '008': ['ALB', 'al', 'Arnavutluk', 'Avrupa', 'Tiran', 2.75, 27, false, 'Parlamenter Cumhuriyet', 'Edi Rama', 'Başbakan'],
  '807': ['MKD', 'mk', 'Kuzey Makedonya', 'Avrupa', 'Üsküp', 1.83, 17, true, 'Parlamenter Cumhuriyet', 'Hristijan Mickoski', 'Başbakan'],
  '112': ['BLR', 'by', 'Belarus', 'Avrupa', 'Minsk', 9.1, 75, true, 'Başkanlık Cumhuriyeti', 'Aleksandr Lukaşenko', 'Devlet Başkanı'],
  '498': ['MDA', 'md', 'Moldova', 'Avrupa', 'Kişinev', 2.5, 18.5, true, 'Parlamenter Cumhuriyet', 'Maia Sandu', 'Cumhurbaşkanı'],
  '440': ['LTU', 'lt', 'Litvanya', 'Avrupa', 'Vilnius', 2.9, 85, false, 'Yarı Başkanlık Cumhuriyeti', 'Gitanas Nausėda', 'Cumhurbaşkanı'],
  '428': ['LVA', 'lv', 'Letonya', 'Avrupa', 'Riga', 1.87, 46, false, 'Parlamenter Cumhuriyet', 'Edgars Rinkēvičs', 'Cumhurbaşkanı'],
  '233': ['EST', 'ee', 'Estonya', 'Avrupa', 'Tallinn', 1.37, 44, false, 'Parlamenter Cumhuriyet', 'Kristen Michal', 'Başbakan'],
  '442': ['LUX', 'lu', 'Lüksemburg', 'Avrupa', 'Lüksemburg', 0.67, 92, true, 'Anayasal Monarşi', 'Luc Frieden', 'Başbakan'],
  '196': ['CYP', 'cy', 'Güney Kıbrıs', 'Avrupa', 'Lefkoşa', 0.93, 35, false, 'Başkanlık Cumhuriyeti', 'Nikos Hristodulidis', 'Cumhurbaşkanı'],
  '470': ['MLT', 'mt', 'Malta', 'Avrupa', 'Valletta', 0.55, 24, false, 'Parlamenter Cumhuriyet', 'Robert Abela', 'Başbakan'],
  '020': ['AND', 'ad', 'Andorra', 'Avrupa', 'Andorra la Vella', 0.08, 4.0, true, 'Parlamenter Prenslik', 'Xavier Espot Zamora', 'Hükümet Başkanı'],
  '492': ['MCO', 'mc', 'Monako', 'Avrupa', 'Monako', 0.04, 9.5, false, 'Anayasal Monarşi', 'Prens II. Albert', 'Hükümdar Prens'],
  '674': ['SMR', 'sm', 'San Marino', 'Avrupa', 'San Marino', 0.034, 2.1, true, 'Parlamenter Cumhuriyet', 'Naip Kaptanlar Konseyi', 'Devlet Başkanı'],
  '438': ['LIE', 'li', 'Lihtenştayn', 'Avrupa', 'Vaduz', 0.04, 8.0, true, 'Anayasal Monarşi', 'Prens Hans-Adam II', 'Prens'],
  '336': ['VAT', 'va', 'Vatikan', 'Avrupa', 'Vatikan', 0.001, 0.4, true, 'Teokratik Monarşi', 'Papalık Makamı', 'Devlet Başkanı'],

  // === MIDDLE EAST & CAUCASUS ===
  '368': ['IRQ', 'iq', 'Irak', 'Orta Doğu', 'Bağdat', 45.5, 272, false, 'Federal Parlamenter Cumhuriyet', 'Muhammed Şiya es-Sudani', 'Başbakan'],
  '760': ['SYR', 'sy', 'Suriye', 'Orta Doğu', 'Şam', 23.8, 28, false, 'Geçiş Cumhuriyeti', 'Ahmed eş-Şara', 'Geçici Devlet Başkanı'],
  '400': ['JOR', 'jo', 'Ürdün', 'Orta Doğu', 'Amman', 11.5, 54, false, 'Anayasal Monarşi', 'Kral II. Abdullah', 'Kral'],
  '422': ['LBN', 'lb', 'Lübnan', 'Orta Doğu', 'Beyrut', 5.5, 24, false, 'Parlamenter Cumhuriyet', 'Joseph Avn', 'Cumhurbaşkanı'],
  '275': ['PSE', 'ps', 'Filistin', 'Orta Doğu', 'Ramallah', 5.5, 19, false, 'Yarı Başkanlık Yönetimi', 'Mahmud Abbas', 'Devlet Başkanı'],
  '784': ['ARE', 'ae', 'Birleşik Arap Emirlikleri', 'Orta Doğu', 'Abu Dabi', 10.6, 545, false, 'Federal Mutlak Monarşi', 'Muhammed bin Zayid', 'Devlet Başkanı'],
  '634': ['QAT', 'qa', 'Katar', 'Orta Doğu', 'Doha', 3.0, 228, false, 'Mutlak Monarşi', 'Temim bin Hamed es-Sani', 'Emir'],
  '414': ['KWT', 'kw', 'Kuveyt', 'Orta Doğu', 'Kuveyt', 4.9, 168, false, 'Anayasal Monarşi', 'Mişal el-Ahmed es-Sabah', 'Emir'],
  '048': ['BHR', 'bh', 'Bahreyn', 'Orta Doğu', 'Manama', 1.6, 48, false, 'Anayasal Monarşi', 'Hamed bin İsa el-Halife', 'Kral'],
  '512': ['OMN', 'om', 'Umman', 'Orta Doğu', 'Maskat', 5.2, 114, false, 'Mutlak Monarşi', 'Heysem bin Tarık', 'Sultan'],
  '887': ['YEM', 'ye', 'Yemen', 'Orta Doğu', 'Sana', 35.2, 22, false, 'Cumhuriyet', 'Reşad el-Alimi', 'Başkanlık Konseyi'],
  '268': ['GEO', 'ge', 'Gürcistan', 'Kafkasya', 'Tiflis', 3.7, 34, false, 'Parlamenter Cumhuriyet', 'İrakli Kobahidze', 'Başbakan'],
  '051': ['ARM', 'am', 'Ermenistan', 'Kafkasya', 'Erivan', 3.0, 26, true, 'Parlamenter Cumhuriyet', 'Nikol Paşinyan', 'Başbakan'],

  // === CENTRAL, SOUTH & EAST ASIA ===
  '860': ['UZB', 'uz', 'Özbekistan', 'Orta Asya', 'Taşkent', 37.2, 116, true, 'Başkanlık Cumhuriyeti', 'Şevket Mirziyoyev', 'Cumhurbaşkanı'],
  '795': ['TKM', 'tm', 'Türkmenistan', 'Orta Asya', 'Aşkabat', 7.1, 66, true, 'Başkanlık Cumhuriyeti', 'Serdar Berdimuhamedov', 'Devlet Başkanı'],
  '417': ['KGZ', 'kg', 'Kırgızistan', 'Orta Asya', 'Bişkek', 7.2, 16, true, 'Başkanlık Cumhuriyeti', 'Sadır Caparov', 'Cumhurbaşkanı'],
  '762': ['TJK', 'tj', 'Tacikistan', 'Orta Asya', 'Duşanbe', 10.4, 14, true, 'Başkanlık Cumhuriyeti', 'İmamali Rahman', 'Cumhurbaşkanı'],
  '004': ['AFG', 'af', 'Afganistan', 'Orta Asya', 'Kabil', 43.4, 17, true, 'İslam Emirliği', 'Hibetullah Ahundzade', 'Emir'],
  '496': ['MNG', 'mn', 'Moğolistan', 'Doğu Asya', 'Ulan Batur', 3.5, 24, true, 'Yarı Başkanlık Cumhuriyeti', 'Uhnaagiyn Hürelsüh', 'Devlet Başkanı'],
  '408': ['PRK', 'kp', 'Kuzey Kore', 'Doğu Asya', 'Pyongyang', 26.2, 32, false, 'Tek Parti Cumhuriyeti', 'Kim Jong-un', 'Yüce Lider'],
  '050': ['BGD', 'bd', 'Bangladeş', 'Güney Asya', 'Dakka', 174.0, 465, false, 'Parlamenter Cumhuriyet', 'Muhammed Yunus', 'Başdanışman'],
  '144': ['LKA', 'lk', 'Sri Lanka', 'Güney Asya', 'Kolombo', 22.0, 88, false, 'Yarı Başkanlık Cumhuriyeti', 'Anura Kumara Dissanayake', 'Devlet Başkanı'],
  '524': ['NPL', 'np', 'Nepal', 'Güney Asya', 'Katmandu', 31.2, 44, true, 'Federal Parlamenter Cumhuriyet', 'K. P. Sharma Oli', 'Başbakan'],
  '064': ['BTN', 'bt', 'Butan', 'Güney Asya', 'Thimphu', 0.79, 3.3, true, 'Anayasal Monarşi', 'Cigte Khesar Namgyel', 'Kral'],
  '462': ['MDV', 'mv', 'Maldivler', 'Güney Asya', 'Male', 0.53, 7.2, false, 'Başkanlık Cumhuriyeti', 'Mohamed Muizzu', 'Devlet Başkanı'],
  '360': ['IDN', 'id', 'Endonezya', 'Güneydoğu Asya', 'Cakarta', 281.0, 1480, false, 'Başkanlık Cumhuriyeti', 'Prabowo Subianto', 'Devlet Başkanı'],
  '704': ['VNM', 'vn', 'Vietnam', 'Güneydoğu Asya', 'Hanoi', 100.8, 485, false, 'Tek Parti Sosyalist Cumhuriyeti', 'Tô Lâm', 'Genel Sekreter'],
  '764': ['THA', 'th', 'Tayland', 'Güneydoğu Asya', 'Bangkok', 71.7, 545, false, 'Anayasal Monarşi', 'Paetongtarn Shinawatra', 'Başbakan'],
  '608': ['PHL', 'ph', 'Filipinler', 'Güneydoğu Asya', 'Manila', 118.0, 485, false, 'Başkanlık Cumhuriyeti', 'Ferdinand Marcos Jr.', 'Devlet Başkanı'],
  '458': ['MYS', 'my', 'Malezya', 'Güneydoğu Asya', 'Kuala Lumpur', 34.6, 455, false, 'Federal Anayasal Monarşi', 'Enver İbrahim', 'Başbakan'],
  '702': ['SGP', 'sg', 'Singapur', 'Güneydoğu Asya', 'Singapur', 6.0, 535, false, 'Parlamenter Cumhuriyet', 'Lawrence Wong', 'Başbakan'],
  '104': ['MMR', 'mm', 'Myanmar', 'Güneydoğu Asya', 'Nepido', 54.8, 68, false, 'Askeri Yönetim', 'Min Aung Hlaing', 'Yönetim Konseyi Başkanı'],
  '116': ['KHM', 'kh', 'Kamboçya', 'Güneydoğu Asya', 'Phnom Penh', 17.2, 47, false, 'Anayasal Monarşi', 'Hun Manet', 'Başbakan'],
  '418': ['LAO', 'la', 'Laos', 'Güneydoğu Asya', 'Vientiane', 7.7, 16, true, 'Tek Parti Sosyalist Cumhuriyeti', 'Thongloun Sisoulith', 'Devlet Başkanı'],
  '096': ['BRN', 'bn', 'Brunei', 'Güneydoğu Asya', 'Bandar Seri Begavan', 0.46, 16.5, false, 'Mutlak Monarşi', 'Hassanal Bolkiah', 'Sultan'],
  '626': ['TLS', 'tl', 'Doğu Timor', 'Güneydoğu Asya', 'Dili', 1.4, 2.3, false, 'Yarı Başkanlık Cumhuriyeti', 'José Ramos-Horta', 'Devlet Başkanı'],

  // === AFRICA ===
  '012': ['DZA', 'dz', 'Cezayir', 'Kuzey Afrika', 'Cezayir', 46.8, 268, false, 'Yarı Başkanlık Cumhuriyeti', 'Abdülmecid Tebbun', 'Cumhurbaşkanı'],
  '504': ['MAR', 'ma', 'Fas', 'Kuzey Afrika', 'Rabat', 38.1, 158, false, 'Anayasal Monarşi', 'Kral VI. Muhammed', 'Kral'],
  '788': ['TUN', 'tn', 'Tunus', 'Kuzey Afrika', 'Tunus', 12.5, 54, false, 'Başkanlık Cumhuriyeti', 'Kays Said', 'Cumhurbaşkanı'],
  '434': ['LBY', 'ly', 'Libya', 'Kuzey Afrika', 'Trablus', 7.0, 48, false, 'Geçiş Yönetimi', 'Abdülhamid Dibeybe', 'Başbakan'],
  '729': ['SDN', 'sd', 'Sudan', 'Kuzey Afrika', 'Hartum', 49.0, 32, false, 'Askeri Geçiş Konseyi', 'Abdülfettah el-Burhan', 'Egemenlik Konseyi Başkanı'],
  '728': ['SSD', 'ss', 'Güney Sudan', 'Afrika', 'Juba', 11.4, 7.5, true, 'Başkanlık Cumhuriyeti', 'Salva Kiir Mayardit', 'Devlet Başkanı'],
  '231': ['ETH', 'et', 'Etiyopya', 'Afrika', 'Addis Ababa', 130.0, 165, true, 'Federal Parlamenter Cumhuriyet', 'Abiy Ahmed', 'Başbakan'],
  '566': ['NGA', 'ng', 'Nijerya', 'Afrika', 'Abuja', 229.0, 260, false, 'Federal Başkanlık Cumhuriyeti', 'Bola Tinubu', 'Devlet Başkanı'],
  '710': ['ZAF', 'za', 'Güney Afrika', 'Afrika', 'Pretoria', 63.0, 405, false, 'Parlamenter Cumhuriyet', 'Cyril Ramaphosa', 'Devlet Başkanı'],
  '404': ['KEN', 'ke', 'Kenya', 'Afrika', 'Nairobi', 56.4, 122, false, 'Başkanlık Cumhuriyeti', 'William Ruto', 'Devlet Başkanı'],
  '834': ['TZA', 'tz', 'Tanzanya', 'Afrika', 'Dodoma', 68.5, 84, false, 'Başkanlık Cumhuriyeti', 'Samia Suluhu Hassan', 'Devlet Başkanı'],
  '800': ['UGA', 'ug', 'Uganda', 'Afrika', 'Kampala', 49.8, 56, true, 'Başkanlık Cumhuriyeti', 'Yoweri Museveni', 'Devlet Başkanı'],
  '288': ['GHA', 'gh', 'Gana', 'Afrika', 'Akra', 34.7, 79, false, 'Başkanlık Cumhuriyeti', 'John Mahama', 'Devlet Başkanı'],
  '384': ['CIV', 'ci', 'Fildişi Sahili', 'Afrika', 'Yamoussoukro', 31.9, 88, false, 'Başkanlık Cumhuriyeti', 'Alassane Ouattara', 'Devlet Başkanı'],
  '686': ['SEN', 'sn', 'Senegal', 'Afrika', 'Dakar', 18.5, 35, false, 'Başkanlık Cumhuriyeti', 'Bassirou Diomaye Faye', 'Devlet Başkanı'],
  '120': ['CMR', 'cm', 'Kamerun', 'Afrika', 'Yaoundé', 29.3, 54, false, 'Başkanlık Cumhuriyeti', 'Paul Biya', 'Devlet Başkanı'],
  '024': ['AGO', 'ao', 'Angola', 'Afrika', 'Luanda', 37.8, 114, false, 'Başkanlık Cumhuriyeti', 'João Lourenço', 'Devlet Başkanı'],
  '180': ['COD', 'cd', 'Kongo DC', 'Afrika', 'Kinşasa', 105.0, 74, false, 'Yarı Başkanlık Cumhuriyeti', 'Félix Tshisekedi', 'Devlet Başkanı'],
  '178': ['COG', 'cg', 'Kongo Cumhuriyeti', 'Afrika', 'Brazzaville', 6.2, 16, false, 'Yarı Başkanlık Cumhuriyeti', 'Denis Sassou Nguesso', 'Devlet Başkanı'],
  '508': ['MOZ', 'mz', 'Mozambik', 'Afrika', 'Maputo', 34.8, 23, false, 'Başkanlık Cumhuriyeti', 'Daniel Chapo', 'Devlet Başkanı'],
  '450': ['MDG', 'mg', 'Madagaskar', 'Afrika', 'Antananarivo', 31.2, 17, false, 'Yarı Başkanlık Cumhuriyeti', 'Andry Rajoelina', 'Devlet Başkanı'],
  '706': ['SOM', 'so', 'Somali', 'Afrika', 'Mogadişu', 18.7, 13, false, 'Federal Parlamenter Cumhuriyet', 'Hasan Şeyh Mahmud', 'Cumhurbaşkanı'],
  '466': ['MLI', 'ml', 'Mali', 'Afrika', 'Bamako', 24.0, 22, true, 'Geçiş Yönetimi', 'Assimi Goïta', 'Geçici Devlet Başkanı'],
  '562': ['NER', 'ne', 'Nijer', 'Afrika', 'Niamey', 27.9, 19, true, 'Geçiş Yönetimi', 'Abdourahamane Tchiani', 'Konsey Başkanı'],
  '148': ['TCD', 'td', 'Çad', 'Afrika', 'Encemine', 18.8, 19, true, 'Başkanlık Cumhuriyeti', 'Mahamat Déby', 'Devlet Başkanı'],
  '854': ['BFA', 'bf', 'Burkina Faso', 'Afrika', 'Ouagadougou', 23.8, 22, true, 'Geçiş Yönetimi', 'Ibrahim Traoré', 'Geçici Devlet Başkanı'],
  '516': ['NAM', 'na', 'Namibya', 'Afrika', 'Windhoek', 3.0, 14, false, 'Yarı Başkanlık Cumhuriyeti', 'Netumbo Nandi-Ndaitwah', 'Devlet Başkanı'],
  '072': ['BWA', 'bw', 'Botsvana', 'Afrika', 'Gaborone', 2.7, 21, true, 'Parlamenter Cumhuriyet', 'Duma Boko', 'Devlet Başkanı'],
  '894': ['ZMB', 'zm', 'Zambiya', 'Afrika', 'Lusaka', 21.3, 30, true, 'Başkanlık Cumhuriyeti', 'Hakainde Hichilema', 'Devlet Başkanı'],
  '716': ['ZWE', 'zw', 'Zimbabve', 'Afrika', 'Harare', 16.9, 36, true, 'Başkanlık Cumhuriyeti', 'Emmerson Mnangagwa', 'Devlet Başkanı'],
  '646': ['RWA', 'rw', 'Ruanda', 'Afrika', 'Kigali', 14.4, 15, true, 'Başkanlık Cumhuriyeti', 'Paul Kagame', 'Devlet Başkanı'],
  '108': ['BDI', 'bi', 'Burundi', 'Afrika', 'Gitega', 13.6, 4.2, true, 'Başkanlık Cumhuriyeti', 'Évariste Ndayishimiye', 'Devlet Başkanı'],
  '454': ['MWI', 'mw', 'Malavi', 'Afrika', 'Lilongwe', 21.5, 13, true, 'Başkanlık Cumhuriyeti', 'Lazarus Chakwera', 'Devlet Başkanı'],
  '266': ['GAB', 'ga', 'Gabon', 'Afrika', 'Libreville', 2.5, 22, false, 'Geçiş Cumhuriyeti', 'Brice Oligui Nguema', 'Geçici Devlet Başkanı'],
  '226': ['GNQ', 'gq', 'Ekvator Ginesi', 'Afrika', 'Malabo', 1.8, 12, false, 'Başkanlık Cumhuriyeti', 'Teodoro Obiang Nguema', 'Devlet Başkanı'],
  '204': ['BEN', 'bj', 'Benin', 'Afrika', 'Porto-Novo', 14.1, 21, false, 'Başkanlık Cumhuriyeti', 'Patrice Talon', 'Devlet Başkanı'],
  '768': ['TGO', 'tg', 'Togo', 'Afrika', 'Lomé', 9.3, 10, false, 'Parlamenter Cumhuriyet', 'Faure Gnassingbé', 'Devlet Başkanı'],
  '324': ['GIN', 'gn', 'Gine', 'Afrika', 'Konakri', 14.5, 25, false, 'Geçiş Yönetimi', 'Mamady Doumbouya', 'Geçici Devlet Başkanı'],
  '694': ['SLE', 'sl', 'Sierra Leone', 'Afrika', 'Freetown', 8.9, 5.0, false, 'Başkanlık Cumhuriyeti', 'Julius Maada Bio', 'Devlet Başkanı'],
  '430': ['LBR', 'lr', 'Liberya', 'Afrika', 'Monrovia', 5.5, 4.8, false, 'Başkanlık Cumhuriyeti', 'Joseph Boakai', 'Devlet Başkanı'],
  '478': ['MRT', 'mr', 'Moritanya', 'Afrika', 'Nuakşot', 5.0, 11, false, 'Yarı Başkanlık Cumhuriyeti', 'Muhammed Veled Gazvani', 'Cumhurbaşkanı'],
  '270': ['GMB', 'gm', 'Gambiya', 'Afrika', 'Banjul', 2.8, 2.6, false, 'Başkanlık Cumhuriyeti', 'Adama Barrow', 'Devlet Başkanı'],
  '624': ['GNB', 'gw', 'Gine-Bissau', 'Afrika', 'Bissau', 2.2, 2.2, false, 'Yarı Başkanlık Cumhuriyeti', 'Umaro Sissoco Embaló', 'Devlet Başkanı'],
  '140': ['CAF', 'cf', 'Orta Afrika Cumhuriyeti', 'Afrika', 'Bangui', 5.9, 2.8, true, 'Başkanlık Cumhuriyeti', 'Faustin-Archange Touadéra', 'Devlet Başkanı'],
  '232': ['ERI', 'er', 'Eritre', 'Afrika', 'Asmara', 3.8, 2.7, false, 'Tek Parti Cumhuriyeti', 'Isaias Afwerki', 'Devlet Başkanı'],
  '262': ['DJI', 'dj', 'Cibuti', 'Afrika', 'Cibuti', 1.15, 4.4, false, 'Başkanlık Cumhuriyeti', 'İsmail Ömer Gulle', 'Cumhurbaşkanı'],
  '748': ['SWZ', 'sz', 'Esvatini', 'Afrika', 'Mbabane', 1.23, 5.1, true, 'Mutlak Monarşi', 'Kral III. Mswati', 'Kral'],
  '426': ['LSO', 'ls', 'Lesotho', 'Afrika', 'Maseru', 2.34, 2.4, true, 'Anayasal Monarşi', 'Sam Matekane', 'Başbakan'],
  '480': ['MUS', 'mu', 'Mauritius', 'Afrika', 'Port Louis', 1.27, 16.5, false, 'Parlamenter Cumhuriyet', 'Navin Ramgoolam', 'Başbakan'],
  '132': ['CPV', 'cv', 'Yeşil Burun', 'Afrika', 'Praia', 0.6, 2.8, false, 'Yarı Başkanlık Cumhuriyeti', 'José Maria Neves', 'Cumhurbaşkanı'],
  '174': ['COM', 'km', 'Komorlar', 'Afrika', 'Moroni', 0.87, 1.5, false, 'Federal Başkanlık Cumhuriyeti', 'Azali Assoumani', 'Devlet Başkanı'],
  '690': ['SYC', 'sc', 'Seyşeller', 'Afrika', 'Victoria', 0.12, 2.2, false, 'Başkanlık Cumhuriyeti', 'Wavel Ramkalawan', 'Devlet Başkanı'],
  '678': ['STP', 'st', 'São Tomé ve Príncipe', 'Afrika', 'São Tomé', 0.23, 0.75, false, 'Yarı Başkanlık Cumhuriyeti', 'Carlos Vila Nova', 'Devlet Başkanı'],

  // === AMERICAS & OCEANIA ===
  '484': ['MEX', 'mx', 'Meksika', 'Kuzey Amerika', 'Meksiko', 130.5, 1890, false, 'Federal Başkanlık Cumhuriyeti', 'Claudia Sheinbaum', 'Devlet Başkanı'],
  '032': ['ARG', 'ar', 'Arjantin', 'Güney Amerika', 'Buenos Aires', 46.7, 645, false, 'Federal Başkanlık Cumhuriyeti', 'Javier Milei', 'Devlet Başkanı'],
  '170': ['COL', 'co', 'Kolombiya', 'Güney Amerika', 'Bogota', 52.8, 415, false, 'Başkanlık Cumhuriyeti', 'Gustavo Petro', 'Devlet Başkanı'],
  '152': ['CHL', 'cl', 'Şili', 'Güney Amerika', 'Santiago', 19.7, 345, false, 'Başkanlık Cumhuriyeti', 'Gabriel Boric', 'Devlet Başkanı'],
  '604': ['PER', 'pe', 'Peru', 'Güney Amerika', 'Lima', 34.4, 290, false, 'Başkanlık Cumhuriyeti', 'Dina Boluarte', 'Devlet Başkanı'],
  '862': ['VEN', 've', 'Venezuela', 'Güney Amerika', 'Karakas', 28.9, 108, false, 'Federal Başkanlık Cumhuriyeti', 'Nicolás Maduro', 'Devlet Başkanı'],
  '218': ['ECU', 'ec', 'Ekvador', 'Güney Amerika', 'Quito', 18.4, 124, false, 'Başkanlık Cumhuriyeti', 'Daniel Noboa', 'Devlet Başkanı'],
  '068': ['BOL', 'bo', 'Bolivya', 'Güney Amerika', 'La Paz', 12.6, 48, true, 'Başkanlık Cumhuriyeti', 'Luis Arce', 'Devlet Başkanı'],
  '600': ['PRY', 'py', 'Paraguay', 'Güney Amerika', 'Asunción', 7.0, 46, true, 'Başkanlık Cumhuriyeti', 'Santiago Peña', 'Devlet Başkanı'],
  '858': ['URY', 'uy', 'Uruguay', 'Güney Amerika', 'Montevideo', 3.45, 84, false, 'Başkanlık Cumhuriyeti', 'Yamandú Orsi', 'Devlet Başkanı'],
  '328': ['GUY', 'gy', 'Guyana', 'Güney Amerika', 'Georgetown', 0.83, 24, false, 'Başkanlık Cumhuriyeti', 'Irfaan Ali', 'Devlet Başkanı'],
  '740': ['SUR', 'sr', 'Surinam', 'Güney Amerika', 'Paramaribo', 0.63, 4.5, false, 'Parlamenter Cumhuriyet', 'Chan Santokhi', 'Devlet Başkanı'],
  '192': ['CUB', 'cu', 'Küba', 'Kuzey Amerika', 'Havana', 11.0, 105, false, 'Tek Parti Sosyalist Cumhuriyeti', 'Miguel Díaz-Canel', 'Devlet Başkanı'],
  '214': ['DOM', 'do', 'Dominik Cumhuriyeti', 'Kuzey Amerika', 'Santo Domingo', 11.4, 130, false, 'Başkanlık Cumhuriyeti', 'Luis Abinader', 'Devlet Başkanı'],
  '320': ['GTM', 'gt', 'Guatemala', 'Kuzey Amerika', 'Guatemala', 18.4, 114, false, 'Başkanlık Cumhuriyeti', 'Bernardo Arévalo', 'Devlet Başkanı'],
  '188': ['CRI', 'cr', 'Kosta Rika', 'Kuzey Amerika', 'San José', 5.3, 98, false, 'Başkanlık Cumhuriyeti', 'Rodrigo Chaves', 'Devlet Başkanı'],
  '591': ['PAN', 'pa', 'Panama', 'Kuzey Amerika', 'Panama', 4.5, 90, false, 'Başkanlık Cumhuriyeti', 'José Raúl Mulino', 'Devlet Başkanı'],
  '340': ['HND', 'hn', 'Honduras', 'Kuzey Amerika', 'Tegucigalpa', 10.8, 37, false, 'Başkanlık Cumhuriyeti', 'Xiomara Castro', 'Devlet Başkanı'],
  '222': ['SLV', 'sv', 'El Salvador', 'Kuzey Amerika', 'San Salvador', 6.4, 36, false, 'Başkanlık Cumhuriyeti', 'Nayib Bukele', 'Devlet Başkanı'],
  '558': ['NIC', 'ni', 'Nikaragua', 'Kuzey Amerika', 'Managua', 7.1, 19, false, 'Başkanlık Cumhuriyeti', 'Daniel Ortega', 'Devlet Başkanı'],
  '332': ['HTI', 'ht', 'Haiti', 'Kuzey Amerika', 'Port-au-Prince', 11.8, 22, false, 'Geçiş Konseyi', 'Geçiş Başkanlık Konseyi', 'Konsey Başkanı'],
  '388': ['JAM', 'jm', 'Jamaika', 'Kuzey Amerika', 'Kingston', 2.83, 21, false, 'Anayasal Monarşi', 'Andrew Holness', 'Başbakan'],
  '780': ['TTO', 'tt', 'Trinidad ve Tobago', 'Kuzey Amerika', 'Port of Spain', 1.54, 29, false, 'Parlamenter Cumhuriyet', 'Keith Rowley', 'Başbakan'],
  '044': ['BHS', 'bs', 'Bahamalar', 'Kuzey Amerika', 'Nassau', 0.41, 15, false, 'Anayasal Monarşi', 'Philip Davis', 'Başbakan'],
  '052': ['BRB', 'bb', 'Barbados', 'Kuzey Amerika', 'Bridgetown', 0.28, 7.0, false, 'Parlamenter Cumhuriyet', 'Mia Mottley', 'Başbakan'],
  '084': ['BLZ', 'bz', 'Belize', 'Kuzey Amerika', 'Belmopan', 0.42, 3.4, false, 'Anayasal Monarşi', 'Johnny Briceño', 'Başbakan'],
  '630': ['PRI', 'pr', 'Porto Riko', 'Kuzey Amerika', 'San Juan', 3.2, 120, false, 'Özerk Bölge', 'Jenniffer González', 'Vali'],
  '304': ['GRL', 'gl', 'Grönland', 'Kuzey Amerika', 'Nuuk', 0.057, 3.6, false, 'Özerk Parlamento', 'Múte Bourup Egede', 'Başbakan'],
  '554': ['NZL', 'nz', 'Yeni Zelanda', 'Okyanusya', 'Wellington', 5.3, 265, false, 'Anayasal Monarşi', 'Christopher Luxon', 'Başbakan'],
  '598': ['PNG', 'pg', 'Papua Yeni Gine', 'Okyanusya', 'Port Moresby', 10.6, 33, false, 'Anayasal Monarşi', 'James Marape', 'Başbakan'],
  '242': ['FJI', 'fj', 'Fiji', 'Okyanusya', 'Suva', 0.94, 5.8, false, 'Parlamenter Cumhuriyet', 'Sitiveni Rabuka', 'Başbakan'],
  '090': ['SLB', 'sb', 'Solomon Adaları', 'Okyanusya', 'Honiara', 0.76, 1.8, false, 'Anayasal Monarşi', 'Jeremiah Manele', 'Başbakan'],
  '548': ['VUT', 'vu', 'Vanuatu', 'Okyanusya', 'Port Vila', 0.34, 1.2, false, 'Parlamenter Cumhuriyet', 'Charlot Salwai', 'Başbakan'],
  '882': ['WSM', 'ws', 'Samoa', 'Okyanusya', 'Apia', 0.23, 1.0, false, 'Parlamenter Cumhuriyet', 'Fiamē Naomi Mataʻafa', 'Başbakan'],
  '776': ['TON', 'to', 'Tonga', 'Okyanusya', 'Nukuʻalofa', 0.11, 0.58, false, 'Anayasal Monarşi', 'Kral VI. Tupou', 'Kral'],
  '296': ['KIR', 'ki', 'Kiribati', 'Okyanusya', 'Tarawa', 0.13, 0.32, false, 'Başkanlık Cumhuriyeti', 'Taneti Maamau', 'Devlet Başkanı'],
  '583': ['FSM', 'fm', 'Mikronezya', 'Okyanusya', 'Palikir', 0.11, 0.48, false, 'Federal Cumhuriyet', 'Wesley Simina', 'Devlet Başkanı'],
  '584': ['MHL', 'mh', 'Marshall Adaları', 'Okyanusya', 'Majuro', 0.042, 0.29, false, 'Başkanlık Cumhuriyeti', 'Hilda Heine', 'Devlet Başkanı'],
  '585': ['PLW', 'pw', 'Palau', 'Okyanusya', 'Ngerulmud', 0.018, 0.31, false, 'Başkanlık Cumhuriyeti', 'Surangel Whipps Jr.', 'Devlet Başkanı'],
  '520': ['NRU', 'nr', 'Nauru', 'Okyanusya', 'Yaren', 0.013, 0.16, false, 'Parlamenter Cumhuriyet', 'David Adeang', 'Devlet Başkanı'],
  '344': ['HKG', 'hk', 'Hong Kong', 'Doğu Asya', 'Hong Kong', 7.5, 410, false, 'Özel İdari Bölge', 'John Lee', 'İcra Başkanı'],
  '732': ['ESH', 'eh', 'Batı Sahra', 'Kuzey Afrika', 'Layun', 0.62, 1.5, false, 'Özerk Yönetim', 'İbrahim Gali', 'Yönetim Lideri'],
};

/** Non-numeric named entities in countries-50m.json (Kosovo, N. Cyprus, Somaliland) */
export const ENGLISH_NAME_FALLBACK_CATALOG: Record<string, CompactCountryMeta> = {
  'Kosovo': ['XKX', 'xk', 'Kosova', 'Avrupa', 'Priştine', 1.75, 11.2, true, 'Parlamenter Cumhuriyet', 'Albin Kurti', 'Başbakan'],
  'N. Cyprus': ['XNC', 'tr', 'KKTC', 'Avrasya', 'Lefkoşa', 0.41, 5.2, false, 'Yarı Başkanlık Cumhuriyeti', 'Ersin Tatar', 'Cumhurbaşkanı'],
  'Somaliland': ['SOL', 'so', 'Somaliland', 'Afrika', 'Hargeisa', 5.7, 3.8, false, 'Başkanlık Cumhuriyeti', 'Abdirahman Mohamed Abdullahi', 'Cumhurbaşkanı'],
};

/** Reverse lookup from ISO3 to CompactCountryMeta */
const ISO3_TO_META = new Map<string, { isoNumeric: string; meta: CompactCountryMeta }>();
for (const [num, meta] of Object.entries(ISO_NUMERIC_CATALOG)) {
  if (!ISO3_TO_META.has(meta[0])) {
    ISO3_TO_META.set(meta[0], { isoNumeric: num, meta });
  }
}
for (const meta of Object.values(ENGLISH_NAME_FALLBACK_CATALOG)) {
  if (!ISO3_TO_META.has(meta[0])) {
    ISO3_TO_META.set(meta[0], { isoNumeric: meta[0], meta });
  }
}

export function getCompactCountryMetaByIso3(iso3: string): CompactCountryMeta | undefined {
  return ISO3_TO_META.get(iso3.toUpperCase())?.meta;
}

export function getCompactCountryMetaByIsoNumeric(isoNumeric: string, englishName?: string): CompactCountryMeta | undefined {
  const padded = isoNumeric.padStart(3, '0');
  if (ISO_NUMERIC_CATALOG[padded]) return ISO_NUMERIC_CATALOG[padded];
  if (ISO_NUMERIC_CATALOG[isoNumeric]) return ISO_NUMERIC_CATALOG[isoNumeric];
  if (englishName && ENGLISH_NAME_FALLBACK_CATALOG[englishName]) {
    return ENGLISH_NAME_FALLBACK_CATALOG[englishName];
  }
  return undefined;
}

export function isLandlockedCountry(countryId: string): boolean {
  if (LANDLOCKED_ISO3.has(countryId.toUpperCase())) return true;
  const meta = getCompactCountryMetaByIso3(countryId);
  return meta ? meta[7] : false;
}

function deterministicHash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h;
}

function derivePaletteColor(seed: string): string {
  const palette = [
    '#3b6b8c', '#4a7c59', '#8c533b', '#6d4c7d', '#3e7b78',
    '#8c723b', '#4d658d', '#7a4b5e', '#587845', '#7f5e42',
  ];
  return palette[deterministicHash(seed) % palette.length];
}

function formatTurkishDisplayName(raw: string): string {
  if (!raw) return 'Bilinmeyen Ülke';
  if (raw === raw.toLocaleUpperCase('tr-TR') && raw.length > 3) {
    return raw
      .split(/\s+/)
      .map((w) => w.charAt(0).toLocaleUpperCase('tr-TR') + w.slice(1).toLocaleLowerCase('tr-TR'))
      .join(' ');
  }
  return raw;
}

function buildCountryDataFromMeta(
  isoNumeric: string,
  meta: CompactCountryMeta,
  shape?: WorldCountryShape
): CountryData {
  const [iso3, iso2, name, region, capital, popM, gdpB, , regimeType, leaderName, leaderTitle] = meta;
  const population = Number(Math.max(0.01, popM).toFixed(2));
  const gdp = Number(Math.max(0.2, gdpB).toFixed(1));
  const hash = deterministicHash(iso3);
  const stability = Math.max(46, Math.min(86, 56 + (hash % 27)));
  const treasury = Math.max(95, Math.round(Math.min(5400, Math.sqrt(gdp) * 34 + 120)));
  const techPoints = Number(Math.max(4.5, Math.min(34.0, 5.5 + Math.log10(gdp + 1) * 5.8 + (hash % 4))).toFixed(1));
  const manpower = Math.max(1_800, Math.round(population * 580));
  const [lon, lat] = shape ? worldToLonLat(shape.labelX, shape.labelY) : [12, 24];

  const ideologyByRegime =
    regimeType.includes('Tek Parti')
      ? 'Devlet Sosyalizmi'
      : regimeType.includes('Monarşi')
        ? 'Kurumsal Monarşi & İstikrar'
        : regimeType.includes('İslam')
          ? 'İslami Cumhuriyet & Egemenlik'
          : 'Ulusal Kalkınma & Denge';

  return {
    id: iso3,
    iso2,
    isoNumeric: isoNumeric.padStart(3, '0'),
    name,
    code: iso3,
    region,
    capitalId: `${iso3.toLowerCase()}_${capital.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`,
    leaderName,
    leaderTitle,
    regimeType,
    ideology: ideologyByRegime,
    rulingParty: `${name} Ulusal İktidar Koalisyonu`,
    nextElectionDate: regimeType.includes('Mutlak') || regimeType.includes('Tek Parti') ? 'Konsey Takvimi' : '2027 - 2029',
    bureaucracy: Math.max(130, Math.min(235, 148 + (hash % 75))),
    publicSupport: Number((48 + (hash % 24)).toFixed(1)),
    population,
    manpower,
    gdp,
    treasury,
    techPoints,
    stability,
    color: shape?.baseColor || derivePaletteColor(iso3),
    labelPoint: [Number(lon.toFixed(2)), Number(lat.toFixed(2))],
    description: `${name} (${capital}) — 2026 ${regimeType.toLocaleLowerCase('tr-TR')} yönetimi altında ${region} bölgesinde stratejik aktör.`,
  };
}

/**
 * Hydrates ALL playable countries on the 50m world map by combining:
 * 1) Preserved 20 rich countries from `/public/live-data/countries.json` (unchanged IDs & portraits)
 * 2) Remaining 7+ hand-crafted 2026 Major Powers (ESP, ISR, PAK, KOR, POL, TWN, CHE, etc.)
 * 3) Every other sovereign country polygon in `world-atlas/countries-50m.json` (excluding Antarctica)
 */
export function hydrateAllWorldCountries(
  baseCountries: CountryData[],
  worldShapes: WorldCountryShape[]
): CountryData[] {
  const shapeByIsoNum = new Map<string, WorldCountryShape>();
  const shapeByEngName = new Map<string, WorldCountryShape>();
  for (const s of worldShapes) {
    if (s.isoNumeric === '010' || s.englishName === 'Antarctica') continue;
    const prev = shapeByIsoNum.get(s.isoNumeric);
    if (!prev || s.area > prev.area) {
      shapeByIsoNum.set(s.isoNumeric, s);
    }
    if (s.englishName) {
      const prevN = shapeByEngName.get(s.englishName);
      if (!prevN || s.area > prevN.area) {
        shapeByEngName.set(s.englishName, s);
      }
    }
  }

  const byIso3 = new Map<string, CountryData>();
  const seenIsoNum = new Set<string>();

  // 1. Preserve all base countries from countries.json exactly
  for (const c of baseCountries) {
    byIso3.set(c.id, c);
    if (c.isoNumeric) seenIsoNum.add(c.isoNumeric.padStart(3, '0'));
  }

  // 2. Hydrate every entry in our canonical ISO_NUMERIC_CATALOG
  for (const [isoNum, meta] of Object.entries(ISO_NUMERIC_CATALOG)) {
    const iso3 = meta[0];
    if (byIso3.has(iso3)) continue;
    const shape = shapeByIsoNum.get(isoNum);
    byIso3.set(iso3, buildCountryDataFromMeta(isoNum, meta, shape));
    seenIsoNum.add(isoNum);
  }

  // 3. Hydrate named territories (Kosovo, KKTC, Somaliland)
  for (const [engName, meta] of Object.entries(ENGLISH_NAME_FALLBACK_CATALOG)) {
    const iso3 = meta[0];
    if (byIso3.has(iso3)) continue;
    const shape = shapeByEngName.get(engName);
    if (shape) {
      byIso3.set(iso3, buildCountryDataFromMeta(shape.isoNumeric || iso3, meta, shape));
    }
  }

  // 4. Catch-all: any remaining inhabited country polygon on the map gets deterministically hydrated
  for (const shape of worldShapes) {
    if (shape.isoNumeric === '010' || shape.englishName === 'Antarctica') continue;
    if (shape.englishName === 'Ashmore and Cartier Is.' || shape.englishName === 'Siachen Glacier') continue;
    if (shape.englishName === 'Indian Ocean Ter.' || shape.englishName === 'Fr. S. Antarctic Lands') continue;
    if (shape.englishName === 'Heard I. and McDonald Is.' || shape.englishName === 'S. Geo. and the Is.') continue;
    if (shape.englishName === 'Br. Indian Ocean Ter.') continue;

    const padded = shape.isoNumeric ? shape.isoNumeric.padStart(3, '0') : '';
    if (padded && seenIsoNum.has(padded)) continue;
    if (shape.englishName && ENGLISH_NAME_FALLBACK_CATALOG[shape.englishName]) continue;

    const cleanName = formatTurkishDisplayName(shape.turkishName || shape.englishName);
    const iso3 = (padded ? `C${padded}` : cleanName.replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase().padEnd(3, 'X'));
    if (byIso3.has(iso3)) continue;

    const [lon, lat] = worldToLonLat(shape.labelX, shape.labelY);
    const region =
      lon < -30 ? (lat > 14 ? 'Kuzey Amerika' : 'Güney Amerika')
        : lon > 110 && lat < -10 ? 'Okyanusya'
          : lat < 35 && lon > -20 && lon < 52 ? 'Afrika'
            : lon > 52 ? 'Asya'
              : 'Avrupa';
    const estPopM = Math.max(0.05, Math.min(8, Number((Math.sqrt(Math.max(1, shape.area)) * 0.08).toFixed(2))));
    const estGdpB = Math.max(0.4, Number((estPopM * 11.5).toFixed(1)));
    const fallbackMeta: CompactCountryMeta = [
      iso3,
      iso3.slice(0, 2).toLowerCase(),
      cleanName,
      region,
      cleanName,
      estPopM,
      estGdpB,
      false,
      'Cumhuriyet',
      `${cleanName} Devlet Başkanı`,
      'Devlet Başkanı',
    ];
    byIso3.set(iso3, buildCountryDataFromMeta(padded || iso3, fallbackMeta, shape));
    if (padded) seenIsoNum.add(padded);
  }

  // Sort: Turkey first, then Major Powers by GDP desc, then rest alphabetically in Turkish
  const list = Array.from(byIso3.values());
  list.sort((a, b) => {
    if (a.id === 'TUR') return -1;
    if (b.id === 'TUR') return 1;
    const aMaj = MAJOR_POWER_IDS.has(a.id) ? 1 : 0;
    const bMaj = MAJOR_POWER_IDS.has(b.id) ? 1 : 0;
    if (aMaj !== bMaj) return bMaj - aMaj;
    if (aMaj === 1) return b.gdp - a.gdp;
    return a.name.localeCompare(b.name, 'tr');
  });

  return list;
}

/**
 * Resolves any clicked world polygon (`isoNumeric` / `englishName`) to its canonical hydrated CountryData,
 * never falling back to a broken unplayable `ISO_xxx` stub.
 */
export function resolveCountryByMapShape(
  shape: WorldCountryShape,
  countries: readonly CountryData[]
): CountryData {
  const padded = shape.isoNumeric ? shape.isoNumeric.padStart(3, '0') : '';
  const direct = countries.find(
    (c) =>
      (padded && c.isoNumeric.padStart(3, '0') === padded) ||
      (shape.englishName && ENGLISH_NAME_FALLBACK_CATALOG[shape.englishName]?.[0] === c.id)
  );
  if (direct) return direct;

  const meta = getCompactCountryMetaByIsoNumeric(shape.isoNumeric, shape.englishName);
  if (meta) {
    const byId = countries.find((c) => c.id === meta[0]);
    if (byId) return byId;
    return buildCountryDataFromMeta(padded || meta[0], meta, shape);
  }

  const [lon, lat] = worldToLonLat(shape.labelX, shape.labelY);
  const cleanName = formatTurkishDisplayName(shape.turkishName || shape.englishName);
  const iso3 = padded ? `C${padded}` : 'XUN';
  return buildCountryDataFromMeta(
    padded || iso3,
    [iso3, 'un', cleanName, 'Dünya', cleanName, 1.2, 14, false, 'Cumhuriyet', `${cleanName} Liderliği`, 'Devlet Başkanı'],
    shape
  );
}
