/**
 * Lembrete do app Minhas Finanças.
 *
 * Toda vez que o app abre, ele avisa este script. O script mantém um único
 * evento na sua agenda Google marcado para 3 dias depois, às 19h, repetindo
 * toda semana. Se você abrir o app antes, o evento é empurrado para frente.
 * Se não abrir, a agenda avisa no dia 3 e depois uma vez por semana.
 */

const TITULO = "Minhas Finanças: hora de lançar seus gastos";
const DIAS_SEM_ABRIR = 3;
const HORA = 19; // 19h

function doGet(e) {
  const p = (e && e.parameter) || {};
  const props = PropertiesService.getScriptProperties();
  if (p.app && /^https:\/\//.test(p.app)) props.setProperty("app", p.app);
  if (p.k === "test") { teste_(); return ContentService.createTextOutput("ok-teste"); }
  agendar_();
  return ContentService.createTextOutput("ok");
}

function agendar_() {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const props = PropertiesService.getScriptProperties();
    const hoje = Utilities.formatDate(new Date(), "America/Sao_Paulo", "yyyy-MM-dd");
    if (props.getProperty("dia") === hoje && props.getProperty("serie")) return;
    apagarSerie_(props);
    const base = new Date(hoje + "T" + ("0" + HORA).slice(-2) + ":00:00-03:00");
    const inicio = new Date(base.getTime() + DIAS_SEM_ABRIR * 86400000);
    const fim = new Date(inicio.getTime() + 15 * 60000);
    const serie = CalendarApp.getDefaultCalendar().createEventSeries(
      TITULO, inicio, fim, CalendarApp.newRecurrence().addWeeklyRule(),
      { description: descricao_(props) }
    );
    serie.removeAllReminders();
    serie.addPopupReminder(0);
    props.setProperties({ serie: serie.getId(), dia: hoje });
  } finally {
    lock.releaseLock();
  }
}

function apagarSerie_(props) {
  const id = props.getProperty("serie");
  if (!id) return;
  try {
    const s = CalendarApp.getDefaultCalendar().getEventSeriesById(id);
    if (s) s.deleteEventSeries();
  } catch (err) {}
  props.deleteProperty("serie");
}

function teste_() {
  const inicio = new Date(Date.now() + 2 * 60000);
  const ev = CalendarApp.getDefaultCalendar().createEvent(
    "Teste: " + TITULO, inicio, new Date(inicio.getTime() + 5 * 60000),
    { description: "Evento de teste do lembrete. Pode apagar." }
  );
  ev.removeAllReminders();
  ev.addPopupReminder(0);
}

function descricao_(props) {
  const app = props.getProperty("app");
  return "Faz alguns dias que você não abre o app." + (app ? "\nAbrir: " + app : "") +
    "\nEste aviso some sozinho quando você abrir o app.";
}

/** Rode esta função uma vez pelo editor para autorizar o acesso à agenda. */
function autorizar() {
  CalendarApp.getDefaultCalendar().getName();
  agendar_();
}
