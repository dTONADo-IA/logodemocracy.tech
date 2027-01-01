// Clásicos que Project Gutenberg no tiene en español, por el nombre con que se buscan en español.
// `en` (o `fr`, `it`, `de`) es lo que se busca en el catálogo de ese idioma; si no está, no se ofrece.
// Primero los títulos y al final los autores, porque se usa la primera coincidencia.
'use strict';

const EQUIVALENTES = [
  { es: 'crítica de la razón pura immanuel kant', en: 'critique pure reason kant', de: 'kritik der reinen vernunft kant' },
  { es: 'crítica de la razón práctica immanuel kant', en: 'critique practical reason kant', de: 'kritik praktischen vernunft kant' },
  { es: 'crítica del juicio immanuel kant', en: 'critique judgement kant', de: 'kritik urtheilskraft kant' },
  { es: 'fundamentación de la metafísica de las costumbres kant', en: 'fundamental principles metaphysic morals kant' },
  { es: 'la paz perpetua sobre kant', en: 'perpetual peace kant', de: 'ewigen frieden kant' },
  { es: 'la república platón', en: 'republic plato' },
  { es: 'el banquete platón', en: 'symposium plato' },
  { es: 'apología de sócrates platón', en: 'apology plato' },
  { es: 'fedón platón', en: 'phaedo plato' },
  { es: 'ética a nicómaco aristóteles', en: 'ethics aristotle' },
  { es: 'la política aristóteles', en: 'politics aristotle' },
  { es: 'poética aristóteles', en: 'poetics aristotle' },
  { es: 'discurso del método descartes', en: 'discourse method descartes', fr: 'discours methode descartes' },
  { es: 'ética demostrada según el orden geométrico spinoza', en: 'ethics spinoza' },
  { es: 'el príncipe nicolás maquiavelo', en: 'prince machiavelli', it: 'principe machiavelli' },
  { es: 'leviatán thomas hobbes', en: 'leviathan hobbes' },
  { es: 'el contrato social rousseau', en: 'social contract rousseau', fr: 'contrat social rousseau' },
  { es: 'emilio rousseau', en: 'emile rousseau', fr: 'emile rousseau' },
  { es: 'el espíritu de las leyes montesquieu', en: 'spirit laws montesquieu', fr: 'esprit des lois montesquieu' },
  { es: 'la democracia en américa tocqueville', en: 'democracy america tocqueville', fr: 'democratie amerique tocqueville' },
  { es: 'sobre la libertad john stuart mill', en: 'on liberty mill' },
  { es: 'la riqueza de las naciones adam smith', en: 'wealth of nations smith' },
  { es: 'así habló así hablaba zaratustra nietzsche', en: 'thus spake zarathustra', de: 'sprach zarathustra' },
  { es: 'más allá del bien y del mal nietzsche', en: 'beyond good and evil', de: 'jenseits von gut' },
  { es: 'genealogía de la moral nietzsche', en: 'genealogy of morals', de: 'genealogie der moral' },
  { es: 'el mundo como voluntad y representación schopenhauer', en: 'world as will idea schopenhauer', de: 'welt als wille' },
  { es: 'meditaciones marco aurelio', en: 'meditations marcus aurelius' },
  { es: 'confesiones san agustín', en: 'confessions augustine' },
  { es: 'utopía tomás moro', en: 'utopia more' },
  { es: 'elogio de la locura erasmo de rotterdam', en: 'praise of folly' },
  { es: 'ensayos montaigne', en: 'essays montaigne', fr: 'essais montaigne' },
  { es: 'pensamientos pascal', en: 'pascal pensees', fr: 'pensees pascal' },
  { es: 'el origen de las especies charles darwin', en: 'origin of species darwin' },
  { es: 'orgullo y prejuicio jane austen', en: 'pride and prejudice austen' },
  { es: 'moby dick herman melville', en: 'moby dick melville' },
  { es: 'guerra y paz tolstói', en: 'war and peace tolstoy' },
  { es: 'platón', en: 'plato' },
  { es: 'aristóteles', en: 'aristotle' },
  { es: 'séneca', en: 'seneca' },
  { es: 'cicerón', en: 'cicero' },
  { es: 'epicteto', en: 'epictetus' },
  { es: 'maquiavelo', en: 'machiavelli', it: 'machiavelli' },
  { es: 'tolstói', en: 'tolstoy' }
];

module.exports = { EQUIVALENTES: EQUIVALENTES };
