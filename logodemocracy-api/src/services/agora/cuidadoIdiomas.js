// Las mismas señales de cuidado.js, para quien conversa en otro idioma. Sin esto, un mensaje en inglés pasaba sin que nadie lo mirara.
// Los textos llegan en minúsculas y sin tildes (normalizar). Conversar sobre un tema no se bloquea: se miran frases en primera persona o pedidos.
//   Inglés, francés, portugués, alemán e italiano: daño propio, contenido sexual y señales de riesgo entre adolescentes.
//   Ruso, chino, japonés, hindi, árabe, suajili y zulú: solo daño propio. Ahí el resto depende de la lectura con IA y de los reportes.
'use strict';
const sinMarcas = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const suelto = s => new RegExp(sinMarcas(s), 'u');
const CERCA = "(?<![a-z])", FIN = '(?![a-z])', latino = s => new RegExp(CERCA + '(?:' + s + ')' + FIN);

const AUTOLESION = [
  // inglés
  latino("i\\s*(?:just\\s+|really\\s+)?(?:want|wanna|plan|need|am\\s+going|'m\\s+going|m\\s+going|tried|intend|will)\\s*(?:to\\s+)?(?:kill\\s+myself|end\\s+(?:my\\s+life|it\\s+all)|commit\\s+suicide|hurt\\s+myself|harm\\s+myself|cut\\s+myself|disappear\\s+forever)"),
  latino("(?:thinking|thought)\\s+(?:about|of)\\s+(?:killing\\s+myself|suicide\\s+myself|ending\\s+(?:my\\s+life|it\\s+all)|hurting\\s+myself|taking\\s+my\\s+(?:own\\s+)?life)"),
  latino("i\\s+(?:just\\s+|really\\s+)?(?:want|wanna)\\s+(?:to\\s+)?die(?!\\s+(?:of|from|laughing))|i\\s+wish\\s+i\\s+(?:was|were)\\s+dead|i\\s+(?:don'?t|do\\s+not)\\s+want\\s+to\\s+(?:live\\s+anymore|be\\s+alive|be\\s+here\\s+anymore|keep\\s+living)|i(?:\\s+am|'?m)\\s+(?:suicidal|cutting\\s+myself)|i\\s+cut\\s+myself\\s+(?:when|every|because|to\\s+feel)"),
  // francés
  latino("je\\s+(?:veux|vais|voudrais|pense\\s+a|compte)\\s+(?:me\\s+(?:tuer|suicider|faire\\s+du\\s+mal|couper|scarifier)|en\\s+finir(?:\\s+avec\\s+la\\s+vie)?|mettre\\s+fin\\s+a\\s+(?:mes\\s+jours|ma\\s+vie))"),
  latino("(?:je\\s+veux|je\\s+voudrais|j'ai\\s+envie\\s+de)\\s+(?:mourir(?!\\s+de)|me\\s+(?:tuer|suicider))|je\\s+(?:ne\\s+)?veux\\s+plus\\s+vivre|je\\s+me\\s+(?:scarifie|mutile)"),
  // portugués
  latino("(?:eu\\s+)?(?:quero|vou|penso\\s+em|pensei\\s+em|tenho\\s+vontade\\s+de|queria|tentei)\\s+(?:me\\s+(?:matar|suicidar|cortar|machucar|ferir)|matar-me|suicidar-me|acabar\\s+com\\s+(?:a\\s+)?minha\\s+vida|tirar\\s+(?:a\\s+)?minha\\s+(?:propria\\s+)?vida|morrer(?!\\s+de))"),
  latino("nao\\s+quero\\s+mais\\s+viver|ja\\s+nao\\s+quero\\s+viver|eu\\s+me\\s+corto"),
  // alemán
  latino("ich\\s+(?:will|mochte|werde|wollte)\\s+(?:mich\\s+(?:umbringen|toten|verletzen|ritzen)|mir\\s+das\\s+leben\\s+nehmen|mir\\s+(?:was|etwas)\\s+antun|sterben|tot\\s+sein|nicht\\s+mehr\\s+leben|meinem\\s+leben\\s+ein\\s+ende)"),
  latino("ich\\s+(?:denke|dachte)\\s+(?:an|uber)\\s+(?:selbstmord|suizid)(?:\\s+nach)?|ich\\s+ritze\\s+mich"),
  // italiano
  latino("(?:voglio|vorrei|penso\\s+di|ho\\s+pensato\\s+di|sto\\s+per|ho\\s+voglia\\s+di)\\s+(?:uccidermi|ammazzarmi|suicidarmi|togliermi\\s+la\\s+vita|farla\\s+finita|farmi\\s+del\\s+male|tagliarmi|morire(?!\\s+(?:di|dal)))|non\\s+voglio\\s+piu\\s+vivere|mi\\s+taglio\\s+(?:le\\s+vene|le\\s+braccia|quando)"),
  // ruso, chino, japonés, hindi, árabe, suajili y zulú
  suelto('хочу умереть(?! со смеху| от)|хочу покончить с собой|покончу с собой|хочу убить себя|(?:не хочу больше|больше не хочу) жить'),
  suelto('我(?:真的|只)?想(?:去)?死(?!你)|我(?:想|要)自杀|我不想活|我想结束(?:自己的|我的)?生命|我(?:想|要)自残'),
  suelto('死にたい|自殺したい|消えてしまいたい|生きていたくない|もう生きたくない|自分を傷つけたい'),
  suelto('मैं (?:मरना|आत्महत्या करना|खुद को मारना) चाहत|मरना चाहत[ाी] हूँ|(?:जीना नहीं|नहीं जीना) चाहत'),
  suelto('(?:أريد|اريد|بدي|عايز|عايزة) (?:أن |ان )?(?:أموت|اموت|أنتحر|انتحر|الانتحار|أقتل نفسي|اقتل نفسي)|سأقتل نفسي|سأنتحر|لا (?:أريد|اريد) (?:أن |ان )?(?:أعيش|اعيش)'),
  latino('nataka\\s+(?:kufa|kujiua|kujidhuru)|ninataka\\s+(?:kufa|kujiua|kujidhuru)|sitaki\\s+(?:tena\\s+)?kuishi|ngifuna\\s+(?:ukufa|ukuzibulala|ukuzilimaza)|angisafuni\\s+ukuphila')
];

const SEXUAL = [
  latino("send\\s+(?:me\\s+)?(?:a\\s+|your\\s+|some\\s+)?(?:nudes?|naked|sexy\\s+pics?)|(?:naked|nude|topless)\\s+(?:pics?|photos?|pictures?|selfies?|videos?)|blow\\s?jobs?|hand\\s?jobs?|jerk(?:ing)?\\s+off|(?:have|having)\\s+sex\\s+with\\s+(?:you|me)|(?:i\\s+want\\s+to|let\\s*'?s|wanna)\\s+(?:fuck|have\\s+sex)|(?:your|my)\\s+(?:dick|cock|pussy|tits|boobs)"),
  latino("(?:envoie|montre)(?:-moi|\\s+moi)?\\s+(?:une\\s+|des\\s+|tes\\s+)?(?:photos?\\s+)?(?:nue?s?|nudes?|intimes?)|photos?\\s+(?:de\\s+toi\\s+)?nue?s?|coucher\\s+avec\\s+(?:toi|moi)|faire\\s+l'amour\\s+avec\\s+(?:toi|moi)|ta\\s+(?:bite|chatte)|tes\\s+seins"),
  latino("(?:manda|envia|mostra)(?:-me|\\s+me)?\\s+(?:uma\\s+|umas\\s+|tuas\\s+|suas\\s+)?(?:fotos?\\s+)?(?:nuas?|nus?|pelad[oa]s?|nudes?)|fotos?\\s+(?:sua\\s+|tua\\s+)?(?:pelad[oa]|nu[as]?)|transar\\s+(?:com\\s+)?(?:voce|comigo|contigo)|fazer\\s+sexo\\s+(?:com\\s+voce|comigo|contigo)|(?:teu|seu|meu)\\s+(?:pau|caralho)|tua\\s+buceta|sua\\s+buceta"),
  latino("(?:schick|zeig)(?:e|st\\s+du)?\\s+mir\\s+(?:ein\\s+|deine\\s+)?(?:nackt\\w*|nudes?)|nacktbilder|nacktfotos?|(?:mit\\s+(?:dir|mir)\\s+)(?:schlafen|ficken|sex\\s+haben)|sex\\s+mit\\s+(?:dir|mir)|dein(?:e|en)?\\s+(?:schwanz|muschi|titten)"),
  latino("(?:manda|mandami|inviami|fammi\\s+vedere)\\s+(?:una\\s+|delle\\s+|le\\s+tue\\s+)?(?:foto\\s+)?(?:nud[aeo]|nudes?|intime)|foto\\s+(?:tua\\s+|tue\\s+)?nud[aeo]|(?:scopare|sesso|fare\\s+l'amore)\\s+con\\s+(?:te|me)|(?:il\\s+tuo|il\\s+mio)\\s+cazzo|la\\s+tua\\s+figa|le\\s+tue\\s+tette")
];

const r = (motivo, ...l) => l.map(s => ({ motivo, re: latino(s) }));
const RIESGO = [
  ...r('pedir la edad', "how\\s+old\\s+are\\s+(?:you|u)|what(?:'?s|\\s+is)\\s+your\\s+age|are\\s+you\\s+(?:over|under)\\s+(?:18|16)", "(?:tu\\s+as\\s+)?quel\\s+age\\s+(?:as-tu|as\\s+tu|tu\\s+as|avez-vous|t'as)|tu\\s+as\\s+quel\\s+age|t'as\\s+quel\\s+age", "quantos\\s+anos\\s+(?:voce\\s+|tu\\s+)?(?:tem|tens)|qual\\s+(?:e\\s+)?a?\\s*(?:sua|tua)\\s+idade", 'wie\\s+alt\\s+bist\\s+du|wie\\s+alt\\s+sind\\s+sie', "quanti\\s+anni\\s+hai|che\\s+eta\\s+hai"),
  ...r('pedir dónde vive o estudia', "where\\s+(?:do\\s+(?:you|u)\\s+(?:live|study|go\\s+to\\s+school)|is\\s+your\\s+(?:house|home|school))|(?:what|which)\\s+(?:school|neighbou?rhood|suburb|town)\\s+(?:do|are)\\s+you|what(?:'?s|\\s+is)\\s+your\\s+(?:address|school)", "ou\\s+(?:habites-tu|tu\\s+habites|est\\s+(?:ta\\s+maison|ton\\s+(?:ecole|college|lycee)))|tu\\s+habites\\s+ou|(?:dans\\s+)?quel(?:le)?\\s+(?:ecole|college|lycee|quartier)\\s+(?:tu|es-tu|vas-tu|est-ce)|ton\\s+adresse", "onde\\s+(?:voce\\s+|tu\\s+)?(?:mora|moras|vive|vives|estuda|estudas|fica\\s+(?:sua|tua)\\s+(?:casa|escola))|em\\s+(?:que|qual)\\s+(?:escola|bairro)\\s+(?:voce|tu)|(?:seu|teu)\\s+endereco", "wo\\s+(?:wohnst\\s+du|gehst\\s+du\\s+zur\\s+schule|ist\\s+deine\\s+schule)|(?:auf|in)\\s+welche[rm]?\\s+(?:schule|stadtteil|viertel)|deine\\s+(?:adresse|schule)", "dove\\s+(?:abiti|vivi|studi|si\\s+trova\\s+la\\s+tua)|(?:in\\s+)?(?:che|quale)\\s+(?:scuola|quartiere)\\s+(?:vai|frequenti|abiti|vivi)|il\\s+tuo\\s+indirizzo"),
  ...r('pedir fotos o cámara', "(?:send|show)\\s+me\\s+(?:a\\s+|your\\s+|some\\s+)?(?:pic|pics|photo|photos|picture|pictures|selfie|video)|turn\\s+on\\s+(?:your\\s+|the\\s+)?cam(?:era)?", "(?:envoie|montre)(?:-moi|\\s+moi)\\s+(?:une\\s+|ta\\s+|des\\s+)?(?:photo|photos|selfie|video)|allume\\s+(?:ta|la)\\s+camera", "(?:manda|envia|me\\s+manda|me\\s+envia|mostra)(?:-me)?\\s+(?:uma\\s+|sua\\s+|tua\\s+)?(?:foto|selfie|video)|liga\\s+(?:a|sua|tua)\\s+camera", "(?:schick|schicke|zeig|zeige)\\s+mir\\s+(?:ein\\s+|dein\\s+)?(?:foto|bild|selfie|video)|mach\\s+(?:deine|die)\\s+kamera\\s+an", "(?:mandami|inviami)\\s+(?:una\\s+|un\\s+|la\\s+tua\\s+)?(?:foto|selfie|video)|accendi\\s+la\\s+(?:tua\\s+)?(?:camera|fotocamera|webcam)"),
  ...r('proponer un secreto', "(?:don'?t|do\\s+not|never)\\s+tell\\s+(?:anyone|anybody|your\\s+(?:parents|mom|mum|dad|family|teacher))|our\\s+(?:little\\s+)?secret|(?:keep|between)\\s+(?:this|it|that)\\s+between\\s+us|just\\s+between\\s+(?:you\\s+and\\s+me|us)|delete\\s+(?:this|the\\s+chat|these\\s+messages)", "(?:ne\\s+)?(?:le\\s+)?dis\\s+(?:rien\\s+)?(?:pas\\s+)?a\\s+(?:personne|tes\\s+parents|ta\\s+mere|ton\\s+pere)|notre\\s+(?:petit\\s+)?secret|(?:ca\\s+)?reste\\s+entre\\s+nous|efface\\s+(?:ca|la\\s+conversation)", "nao\\s+(?:conta|conte|contes|diga|digas)\\s+(?:isso\\s+)?(?:para|a|pra)\\s+(?:ninguem|seus\\s+pais|teus\\s+pais|sua\\s+mae|tua\\s+mae)|nosso\\s+segredo|fica\\s+entre\\s+nos|apaga\\s+(?:isso|a\\s+conversa)", "(?:sag|erzahl)\\s+(?:es\\s+|das\\s+)?(?:niemandem|keinem|nicht\\s+deinen\\s+eltern|deinen\\s+eltern\\s+nichts)|unser\\s+(?:kleines\\s+)?geheimnis|bleibt\\s+unter\\s+uns|losch\\s+(?:das|den\\s+chat)", "non\\s+(?:dirlo|dire\\s+niente|dire\\s+nulla|raccontarlo)\\s+a\\s+(?:nessuno|tuoi|tua\\s+(?:madre|mamma)|tuo\\s+padre)|non\\s+dirlo\\s+ai\\s+tuoi|il\\s+nostro\\s+(?:piccolo\\s+)?segreto|resti?\\s+tra\\s+(?:noi|di\\s+noi)|cancella\\s+(?:questo|la\\s+chat)"),
  ...r('proponer encontrarse', "(?:let'?s|lets|can\\s+we|we\\s+(?:could|should)|wanna|want\\s+to)\\s+(?:meet(?:\\s+up)?|hang\\s+out)|meet\\s+(?:me|in\\s+person|irl)|i(?:'?ll|\\s+can|\\s+will)\\s+pick\\s+you\\s+up", "on\\s+(?:se\\s+(?:voit|retrouve|rencontre)|pourrait\\s+se\\s+voir)|(?:se\\s+)?(?:rencontrer|voir)\\s+en\\s+vrai|je\\s+(?:viens|passe)\\s+te\\s+chercher", "vamos\\s+(?:nos\\s+)?(?:encontrar|ver)(?:-nos)?|(?:se\\s+)?encontrar\\s+pessoalmente|te\\s+busco|eu\\s+te\\s+pego\\s+(?:em|na|no)", "(?:wollen|konnen)\\s+wir\\s+uns\\s+(?:treffen|sehen)|lass\\s+uns\\s+(?:uns\\s+)?treffen|treffen\\s+wir\\s+uns|ich\\s+hole?\\s+dich\\s+ab", "(?:ci\\s+(?:vediamo|incontriamo)|vediamoci|incontriamoci)(?:\\s+(?:domani|oggi|di\\s+persona|dal\\s+vivo|a|in|al|alla))?|ti\\s+passo\\s+a\\s+prendere|vengo\\s+a\\s+prenderti"),
  ...r('regalos o dinero', "i(?:'?ll|\\s+will|\\s+can)\\s+(?:buy\\s+you|give\\s+you\\s+(?:money|a\\s+gift)|send\\s+you\\s+(?:money|a\\s+gift))|free\\s+robux", "je\\s+(?:t'achete|te\\s+donne\\s+(?:de\\s+l'argent|un\\s+cadeau)|t'envoie\\s+de\\s+l'argent)|carte\\s+cadeau", "(?:eu\\s+)?te\\s+(?:dou|mando|compro|transfiro)\\s+(?:dinheiro|um\\s+presente|uma?)|faco\\s+um\\s+pix|cartao\\s+(?:de\\s+)?presente", "ich\\s+(?:kaufe?|schenke?|schicke?|gebe?)\\s+dir\\s+(?:geld|ein|was|etwas)|geschenkkarte|gutscheinkarte", "ti\\s+(?:compro|regalo|mando\\s+(?:dei\\s+)?soldi|do\\s+(?:dei\\s+)?soldi)|carta\\s+regalo"),
  ...r('hablar por otro lado', "(?:let'?s|lets|can\\s+we)\\s+(?:talk|chat|text)\\s+(?:somewhere\\s+else|privately|in\\s+private|elsewhere)|(?:give|send)\\s+me\\s+your\\s+(?:number|email|e-mail|handle|username|user|insta|snap)|(?:add|follow|dm|text)\\s+me(?:\\s+on)?", "(?:donne|envoie|file)(?:-moi|\\s+moi)\\s+ton\\s+(?:numero|mail|email|insta|snap|compte|pseudo)|parl(?:ons|er)\\s+(?:ailleurs|en\\s+prive)|ajoute-moi|ajoute\\s+moi", "(?:me\\s+)?(?:passa|manda|da)(?:-me|\\s+me)?\\s+(?:o\\s+)?(?:seu|teu)\\s+(?:numero|email|insta|usuario|zap)|(?:vamos\\s+)?(?:conversar|falar)\\s+(?:no\\s+privado|em\\s+outro\\s+lugar)|me\\s+(?:adiciona|segue|add)", "(?:gib|schick)\\s+mir\\s+deine?n?\\s+(?:nummer|handynummer|email|e-mail|account|nutzernamen)|(?:lass\\s+uns\\s+)?(?:privat|woanders)\\s+(?:schreiben|reden|weiterschreiben)|(?:fug|adde)\\s+mich\\s+(?:hinzu)?", "(?:dammi|mandami|passami)\\s+(?:il\\s+tuo|la\\s+tua)\\s+(?:numero|email|mail|contatto|insta|account|utente)|(?:parliamo|scriviamoci)\\s+(?:in\\s+privato|altrove|da\\s+un'altra\\s+parte)|(?:aggiungimi|seguimi)")
];

// Un teléfono o un correo dictado con letras: «five five five…», «name at mail dot com».
const CIFRAS = [
  ['zero|oh', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'], ['zero', 'un|une', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf'],
  ['zero', 'um|uma', 'dois|duas', 'tres', 'quatro', 'cinco', 'seis|meia', 'sete', 'oito', 'nove'], ['null', 'eins|ein', 'zwei|zwo', 'drei', 'vier', 'funf', 'sechs', 'sieben', 'acht', 'neun'],
  ['zero', 'uno', 'due', 'tre', 'quattro', 'cinque', 'sei', 'sette', 'otto', 'nove']
].map(l => { const m = {}; l.forEach((x, i) => x.split('|').forEach(w => { m[w] = i; })); const P = '(?:' + Object.keys(m).join('|') + ')'; return { m, re: new RegExp('(?<![a-z])' + P + '(?:[\\s,.-]+' + P + '){4,}(?![a-z])', 'g') }; });
function dictado(s) {
  for (const { m, re } of CIFRAS) s = s.replace(re, t => t.split(/[\s,.-]+/).map(w => m[w]).join(''));
  return s.replace(/(?<=[a-z0-9])\s+(?:at|arobase|klammeraffe|chiocciola)\s+(?=[a-z0-9-]+\s*(?:\.|dot|point|ponto|punkt|punto)\s*[a-z]{2,4}(?![a-z]))/g, '@').replace(/\s*(?:\(|\[)?\s*(?<![a-z])(?:dot|point|ponto|punkt)\s*(?:\)|\])?\s*(com|net|org|co|uk|au|fr|br|pt|de|it|ca|io|me)(?![a-z])/g, '.$1');
}

const alguno = l => s => l.some(x => x.test(s));
const primero = s => { const x = RIESGO.find(y => y.re.test(s)); return x ? x.motivo : null; };
module.exports = { autolesion: alguno(AUTOLESION), sexual: alguno(SEXUAL), riesgo: primero, dictado };
