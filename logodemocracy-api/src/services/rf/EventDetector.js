// EventDetector
//
// Solo detecta lo que la persona declara de forma explícita.
// Se eliminó la heurística anterior que contaba como "transferencia"
// cualquier mensaje largo sin signo de pregunta: era una métrica inventada.
// La comprensión ahora se observa con la escalera de ayuda y la
// reformulación (ver hypothesisEngine.js).

const EventDetector = {
  detect({ user_response }) {
    const events = [];
    if (!user_response) return events;
    const text = String(user_response).toLowerCase().trim();

    if (
      text.includes('no entiendo') ||
      text.includes('confuso') ||
      text.includes('qué significa') ||
      text.includes('que significa')
    ) {
      events.push('confusion_detected');
    } else {
      events.push('default_interaction');
    }
    return events;
  }
};

module.exports = EventDetector;
