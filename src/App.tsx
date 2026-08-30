import { FormEvent, useEffect, useState } from "react";
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from "react-leaflet";
import { divIcon } from "leaflet";
import "leaflet/dist/leaflet.css";
import { supabase } from "./lib/supabase";
import {
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  FileImage,
  LockKeyhole,
  MapPin,
  Network,
  Search,
  ShieldCheck,
  Timer,
  UploadCloud,
  Users,
  Wifi,
} from "lucide-react";

type FormValues = {
  fullName: string;
  idNumber: string;
  phone: string;
  email: string;
  state: string;
  municipality: string;
  parish: string;
  address: string;
  customerType: "Hogar" | "Negocio";
  consent: boolean;
};

const initialForm: FormValues = {
  fullName: "",
  idNumber: "",
  phone: "",
  email: "",
  state: "",
  municipality: "",
  parish: "",
  address: "",
  customerType: "Hogar",
  consent: false,
};

const states = [
  "Amazonas", "Anzoátegui", "Apure", "Aragua", "Barinas", "Bolívar", "Carabobo", "Cojedes",
  "Delta Amacuro", "Distrito Capital", "Falcón", "Guárico", "La Guaira", "Lara", "Mérida",
  "Miranda", "Monagas", "Nueva Esparta", "Portuguesa", "Sucre", "Táchira", "Trujillo",
  "Yaracuy", "Zulia",
];

type Coordinates = [number, number];
type PlaceSuggestion = { place_id: number; display_name: string; lat: string; lon: string };

const caracasCenter: Coordinates = [10.4806, -66.9036];

const locationIcon = divIcon({
  className: "wordtec-map-marker",
  html: "<span></span>",
  iconSize: [24, 24],
  iconAnchor: [12, 24],
});

function LocationPicker({ position, onChange }: { position: Coordinates | null; onChange: (value: Coordinates) => void }) {
  useMapEvents({
    click(event) {
      onChange([event.latlng.lat, event.latlng.lng]);
    },
  });

  if (!position) return null;

  return (
    <Marker
      position={position}
      icon={locationIcon}
      draggable
      eventHandlers={{
        dragend(event) {
          const marker = event.target;
          const nextPosition = marker.getLatLng();
          onChange([nextPosition.lat, nextPosition.lng]);
        },
      }}
    />
  );
}

function MapSearch({ onSelect }: { onSelect: (value: Coordinates) => void }) {
  const map = useMap();
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState("");
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);

  useEffect(() => {
    const cleanQuery = query.trim();
    if (cleanQuery.length < 3) {
      setSuggestions([]);
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const response = await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&countrycodes=ve&q=${encodeURIComponent(cleanQuery)}`, {
          headers: { Accept: "application/json" },
          signal: controller.signal,
        });
        if (!response.ok) return;
        setSuggestions(await response.json() as PlaceSuggestion[]);
      } catch {
        if (!controller.signal.aborted) setSuggestions([]);
      }
    }, 350);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  function selectSuggestion(suggestion: PlaceSuggestion) {
    const position: Coordinates = [Number(suggestion.lat), Number(suggestion.lon)];
    map.flyTo(position, Math.max(map.getZoom(), 13), { duration: 1 });
    onSelect(position);
    setQuery(suggestion.display_name.split(",").slice(0, 3).join(", "));
    setSuggestions([]);
    setError("");
  }

  async function handleSearch() {
    const cleanQuery = query.trim();
    if (cleanQuery.length < 3) {
      setError("Escribe al menos 3 caracteres.");
      return;
    }

    if (suggestions[0]) {
      selectSuggestion(suggestions[0]);
      return;
    }

    setSearching(true);
    setError("");
    try {
      const response = await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=ve&q=${encodeURIComponent(cleanQuery)}`, {
        headers: { Accept: "application/json" },
      });
      if (!response.ok) throw new Error("search_failed");
      const results = await response.json() as PlaceSuggestion[];
      if (!results[0]) {
        setError("No encontramos esa zona. Prueba con estado o municipio.");
        return;
      }
      selectSuggestion(results[0]);
    } catch {
      setError("No pudimos buscar ahora. Marca el punto manualmente en el mapa.");
    } finally {
      setSearching(false);
    }
  }

  return (
    <div className="map-search" onClick={(event) => event.stopPropagation()} onMouseDown={(event) => event.stopPropagation()}>
      <div className="map-search-form" role="search">
        <Search aria-hidden="true" />
        <input value={query} onChange={(event) => { setQuery(event.target.value); setError(""); }} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); void handleSearch(); } }} placeholder="Busca estado, municipio o zona" aria-label="Buscar zona en el mapa" />
        <button type="button" onClick={() => void handleSearch()} disabled={searching}>{searching ? "Buscando…" : "Buscar"}</button>
      </div>
      {suggestions.length > 0 && <div className="map-suggestions" role="listbox" aria-label="Sugerencias de ubicación">
        {suggestions.map((suggestion) => <button key={suggestion.place_id} type="button" role="option" onClick={() => selectSuggestion(suggestion)}>{suggestion.display_name}</button>)}
      </div>}
      {error && <p className="map-search-error" role="status">{error}</p>}
    </div>
  );
}

function createRequestId() {
  return `WTC-${Math.floor(100000 + Math.random() * 900000)}`;
}

const whatsappReceiver = "584266159328";

const statusOptions = [
  "Nueva solicitud",
  "En revisión",
  "Factible",
  "No factible",
  "Cliente contactado",
  "Instalación programada",
  "Servicio instalado",
] as const;

type AdminRequest = {
  id: string;
  request_code: string;
  full_name: string;
  id_number: string;
  phone: string;
  email: string | null;
  state: string;
  municipality: string | null;
  parish: string | null;
  address: string;
  customer_type: "Hogar" | "Negocio";
  latitude: number | null;
  longitude: number | null;
  id_document_path: string | null;
  status: string;
  admin_notes: string | null;
  created_at: string;
};

type StatusHistory = {
  id: number;
  solicitud_id: string;
  previous_status: string | null;
  new_status: string;
  changed_at: string;
};

type ActivityPeriod = {
  key: string;
  label: string;
  requests: number;
  feasible: number;
  notFeasible: number;
};

function localDay(dateValue: string | Date) {
  const date = new Date(dateValue);
  date.setHours(0, 0, 0, 0);
  return date;
}

function localWeek(dateValue: string | Date) {
  const date = localDay(dateValue);
  date.setDate(date.getDate() - ((date.getDay() + 6) % 7));
  return date;
}

function periodKey(dateValue: string | Date, weekly: boolean) {
  return (weekly ? localWeek(dateValue) : localDay(dateValue)).toISOString().slice(0, 10);
}

function buildActivityPeriods(requests: AdminRequest[], history: StatusHistory[], weekly: boolean): ActivityPeriod[] {
  const count = weekly ? 8 : 7;
  const today = weekly ? localWeek(new Date()) : localDay(new Date());
  const periods = Array.from({ length: count }, (_, index) => {
    const date = new Date(today);
    date.setDate(date.getDate() - (count - 1 - index) * (weekly ? 7 : 1));
    return date;
  });
  return periods.map((date) => {
    const key = date.toISOString().slice(0, 10);
    const periodHistory = history.filter((event) => periodKey(event.changed_at, weekly) === key);
    const periodRequests = requests.filter((request) => periodKey(request.created_at, weekly) === key);
    return {
      key,
      label: weekly
        ? `${date.getDate()}/${date.getMonth() + 1}`
        : date.toLocaleDateString("es-VE", { weekday: "short", day: "numeric" }).replace(".", ""),
      requests: periodRequests.length,
      feasible: periodHistory.filter((event) => event.new_status === "Factible").length,
      notFeasible: periodHistory.filter((event) => event.new_status === "No factible").length,
    };
  });
}

function formatActivityStatus(status: string) {
  return status === "Factible" ? "Factible" : status === "No factible" ? "No factible" : status;
}

function AdminPanel() {
  const [email, setEmail] = useState("Wordtec2025@gmail.com");
  const [password, setPassword] = useState("");
  const [session, setSession] = useState<Awaited<ReturnType<typeof supabase.auth.getSession>>["data"]["session"]>(null);
  const [requests, setRequests] = useState<AdminRequest[]>([]);
  const [history, setHistory] = useState<StatusHistory[]>([]);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => setSession(nextSession));
    return () => listener.subscription.unsubscribe();
  }, []);

  async function loadRequests() {
    setLoading(true);
    setError("");
    const [{ data, error: loadError }, { data: historyData, error: historyError }] = await Promise.all([
      supabase
      .from("solicitudes")
      .select("*")
      .order("created_at", { ascending: false }),
      supabase
        .from("solicitude_status_history")
        .select("id, solicitud_id, previous_status, new_status, changed_at")
        .order("changed_at", { ascending: false }),
    ]);
    if (loadError || historyError) setError("No se pudieron cargar las solicitudes. Verifica que este usuario sea administrador.");
    else {
      setRequests((data ?? []) as AdminRequest[]);
      setHistory((historyData ?? []) as StatusHistory[]);
    }
    setLoading(false);
  }

  useEffect(() => {
    if (session) void loadRequests();
  }, [session]);

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    const { error: loginError } = await supabase.auth.signInWithPassword({ email, password });
    if (loginError) setError("Correo o contraseña incorrectos.");
    setLoading(false);
  }

  async function updateStatus(id: string, status: string) {
    setError("");
    setMessage("");
    const { error: updateError } = await supabase.from("solicitudes").update({ status }).eq("id", id);
    if (updateError) setError("No se pudo actualizar el estado.");
    else {
      setMessage("Estado actualizado correctamente.");
      await loadRequests();
    }
  }

  if (!session) {
    return (
      <main className="admin-page">
        <section className="admin-login">
          <p className="eyebrow">Wordtec · Acceso privado</p>
          <h1>Panel de solicitudes</h1>
          <p>Inicia sesión para revisar las solicitudes de factibilidad.</p>
          {error && <div className="form-errors" role="alert">{error}</div>}
          <form onSubmit={handleLogin}>
            <label>Correo electrónico<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></label>
            <label>Contraseña<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} required /></label>
            <button className="button button-primary" type="submit" disabled={loading}>{loading ? "Ingresando…" : "Ingresar al panel"}</button>
          </form>
        </section>
      </main>
    );
  }

  const dailyActivity = buildActivityPeriods(requests, history, false);
  const weeklyActivity = buildActivityPeriods(requests, history, true);
  const totalRequests = requests.length;
  const feasibleRequests = requests.filter((request) => request.status === "Factible").length;
  const notFeasibleRequests = requests.filter((request) => request.status === "No factible").length;
  const pendingRequests = requests.filter((request) => ["Nueva solicitud", "En revisión"].includes(request.status)).length;
  const chartMax = Math.max(...dailyActivity.flatMap((period) => [period.feasible, period.notFeasible]), 1);
  const recentHistory = history.slice(0, 8);

  return (
    <main className="admin-page">
      <header className="admin-header">
        <div><p className="eyebrow">Wordtec · Panel privado</p><h1>Solicitudes de factibilidad</h1></div>
        <div className="admin-actions"><button className="button button-secondary" type="button" onClick={() => void loadRequests()}>Actualizar</button><button className="button button-secondary" type="button" onClick={() => void supabase.auth.signOut()}>Cerrar sesión</button></div>
      </header>
      {error && <div className="form-errors" role="alert">{error}</div>}
      {message && <div className="admin-message" role="status">{message}</div>}
      {loading && <p className="admin-empty">Cargando solicitudes…</p>}
      {!loading && requests.length === 0 && <p className="admin-empty">Todavía no hay solicitudes.</p>}
      {!loading && requests.length > 0 && <>
        <section className="admin-summary" aria-label="Resumen de solicitudes">
          <div className="admin-stat"><span>Total recibidas</span><strong>{totalRequests}</strong><small>Solicitudes registradas</small></div>
          <div className="admin-stat admin-stat-positive"><span>Factibles</span><strong>{feasibleRequests}</strong><small>Estado actual</small></div>
          <div className="admin-stat admin-stat-negative"><span>No factibles</span><strong>{notFeasibleRequests}</strong><small>Estado actual</small></div>
          <div className="admin-stat"><span>Pendientes</span><strong>{pendingRequests}</strong><small>Nuevas o en revisión</small></div>
        </section>
        <section className="admin-analytics" aria-label="Actividad de solicitudes">
          <div className="admin-chart-card">
            <div className="admin-section-heading"><div><p className="eyebrow">Movimiento diario</p><h2>Decisiones de los últimos 7 días</h2></div><span className="admin-legend"><i className="legend-feasible" /> Factible <i className="legend-not-feasible" /> No factible</span></div>
            <div className="admin-bars" aria-label="Gráfica de decisiones por día">
              {dailyActivity.map((period) => <div className="admin-bar-column" key={period.key}>
                <div className="admin-bar-values"><span>{period.feasible}</span><span>{period.notFeasible}</span></div>
                <div className="admin-bar-track"><i className="admin-bar feasible" style={{ height: `${period.feasible ? Math.max((period.feasible / chartMax) * 100, 7) : 0}%` }} /><i className="admin-bar not-feasible" style={{ height: `${period.notFeasible ? Math.max((period.notFeasible / chartMax) * 100, 7) : 0}%` }} /></div>
                <small>{period.label}</small>
              </div>)}
            </div>
            <p className="admin-chart-note">La gráfica se actualiza al pulsar “Actualizar” o después de cambiar un estado.</p>
          </div>
          <div className="admin-chart-card">
            <div className="admin-section-heading"><div><p className="eyebrow">Resumen semanal</p><h2>Factibles por semana</h2></div></div>
            <div className="admin-week-list">{weeklyActivity.map((period) => <div className="admin-week-row" key={period.key}><span>Semana del {period.label}</span><strong>{period.feasible}</strong><small>factible{period.feasible === 1 ? "" : "s"}</small></div>)}</div>
          </div>
        </section>
        <section className="admin-activity-card">
          <div className="admin-section-heading"><div><p className="eyebrow">Detalle</p><h2>Últimos cambios de estado</h2></div><span>{history.length} movimiento{history.length === 1 ? "" : "s"} registrado{history.length === 1 ? "" : "s"}</span></div>
          {recentHistory.length === 0 ? <p className="admin-chart-note">Todavía no hay cambios de estado. El primer cambio aparecerá aquí.</p> : <div className="admin-activity-list">{recentHistory.map((event) => <div className="admin-activity-row" key={event.id}><span>{new Date(event.changed_at).toLocaleString("es-VE")}</span><b>{formatActivityStatus(event.previous_status ?? "Nueva solicitud")}</b><em>→</em><strong className={event.new_status === "Factible" ? "is-feasible" : event.new_status === "No factible" ? "is-not-feasible" : ""}>{formatActivityStatus(event.new_status)}</strong></div>)}</div>}
        </section>
      </>}
      <section className="admin-grid">
        {requests.map((request) => (
          <article className="admin-card" key={request.id}>
            <div className="admin-card-top"><strong>{request.request_code}</strong><time>{new Date(request.created_at).toLocaleString("es-VE")}</time></div>
            <h2>{request.full_name}</h2>
            <div className="admin-details">
              <p><b>Cédula:</b> {request.id_number}</p>
              <p><b>Teléfono:</b> {request.phone}</p>
              {request.email && <p><b>Correo:</b> {request.email}</p>}
              <p><b>Tipo:</b> {request.customer_type}</p>
              <p><b>Ubicación:</b> {[request.state, request.municipality, request.parish].filter(Boolean).join(" · ")}</p>
              <p><b>Dirección:</b> {request.address}</p>
              <p><b>Coordenadas:</b> {request.latitude ?? "—"}, {request.longitude ?? "—"}</p>
              <p><b>Foto de cédula:</b> {request.id_document_path ? "Disponible" : "Pendiente de almacenamiento privado"}</p>
            </div>
            <label className="admin-status">Estado<select value={request.status} onChange={(event) => void updateStatus(request.id, event.target.value)}>{statusOptions.map((status) => <option key={status} value={status}>{status}</option>)}</select></label>
          </article>
        ))}
      </section>
    </main>
  );
}

export default function App() {
  if (window.location.hash === "#admin") return <AdminPanel />;

  const [form, setForm] = useState<FormValues>(initialForm);
  const [idFile, setIdFile] = useState<File | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [submitted, setSubmitted] = useState(false);
  const [requestId, setRequestId] = useState("");
  const [location, setLocation] = useState<Coordinates | null>(null);
  const [whatsappLink, setWhatsappLink] = useState("");
  const [saving, setSaving] = useState(false);
  const [currentStatus, setCurrentStatus] = useState("Nueva solicitud");

  useEffect(() => {
    if (!submitted || !requestId) return;

    let active = true;
    const checkStatus = async () => {
      const { data, error } = await supabase.rpc("get_public_solicitud_status", {
        p_request_code: requestId,
      });

      if (!error && active && data?.[0]?.status) {
        setCurrentStatus(data[0].status);
      }
    };

    void checkStatus();
    const timer = window.setInterval(() => void checkStatus(), 10000);

    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [submitted, requestId]);

  function updateField<K extends keyof FormValues>(field: K, value: FormValues[K]) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors: string[] = [];
    if (!form.fullName.trim()) nextErrors.push("Escribe el nombre completo.");
    if (!form.idNumber.trim()) nextErrors.push("Escribe el número de cédula.");
    if (!form.phone.trim()) nextErrors.push("Escribe un número de teléfono.");
    if (!form.state) nextErrors.push("Selecciona el estado.");
    if (!form.address.trim()) nextErrors.push("Escribe la dirección de instalación.");
    if (!location) nextErrors.push("Marca en el mapa la ubicación aproximada de la instalación.");
    if (!idFile) nextErrors.push("Adjunta una foto de la cédula.");
    if (!form.consent) nextErrors.push("Debes aceptar el uso de los datos para revisar la factibilidad.");

    setErrors(nextErrors);
    if (nextErrors.length > 0) return;

    const nextRequestId = createRequestId();
    const coordinates = location ? `${location[0].toFixed(6)},${location[1].toFixed(6)}` : "No indicada";
    setSaving(true);

    const { error: saveError } = await supabase.from("solicitudes").insert({
      request_code: nextRequestId,
      full_name: form.fullName.trim(),
      id_number: form.idNumber.trim(),
      phone: form.phone.trim(),
      email: form.email.trim() || null,
      state: form.state,
      municipality: form.municipality.trim() || null,
      parish: form.parish.trim() || null,
      address: form.address.trim(),
      customer_type: form.customerType,
      latitude: location?.[0] ?? null,
      longitude: location?.[1] ?? null,
      status: "Nueva solicitud",
    });

    if (saveError) {
      console.error("No se pudo guardar la solicitud:", saveError);
      setErrors(["No pudimos guardar la solicitud. Revisa la conexión e inténtalo nuevamente."]);
      setSaving(false);
      return;
    }

    const message = [
      "📡 NUEVA SOLICITUD DE FACTIBILIDAD - WORDTEC",
      `Código: ${nextRequestId}`,
      `Nombre completo: ${form.fullName.trim()}`,
      `Número de cédula: ${form.idNumber.trim()}`,
      `Casa o edificio: ${form.customerType === "Hogar" ? "Casa" : "Negocio"}`,
      `Dirección escrita: ${form.address.trim()}`,
      `Estado: ${form.state}`,
      form.municipality.trim() ? `Municipio: ${form.municipality.trim()}` : "",
      form.parish.trim() ? `Parroquia: ${form.parish.trim()}` : "",
      `Coordenadas: ${coordinates}`,
      `Teléfono del prospecto: ${form.phone.trim()}`,
      form.email.trim() ? `Correo: ${form.email.trim()}` : "",
      "Foto de cédula: no se adjunta en esta prueba.",
    ].filter(Boolean).join("\n");
    const nextWhatsappLink = `https://wa.me/${whatsappReceiver}?text=${encodeURIComponent(message)}`;
    setRequestId(nextRequestId);
    setCurrentStatus("Nueva solicitud");
    setWhatsappLink(nextWhatsappLink);
    window.open(nextWhatsappLink, "_blank", "noopener,noreferrer");
    setSubmitted(true);
    setSaving(false);
    window.setTimeout(() => document.getElementById("respuesta")?.scrollIntoView({ behavior: "smooth", block: "center" }), 20);
  }

  return (
    <main>
      <header className="site-header">
        <a className="brand" href="#inicio" aria-label="Wordtec, inicio">
          <span className="brand-mark"><img src="/wordtec-logo.png" alt="" /></span>
          <span><strong>Wordtec</strong><small>Fibra óptica · Venezuela</small></span>
        </a>
        <nav aria-label="Navegación principal">
          <a href="#como-funciona">Cómo funciona</a>
          <a href="#solicitud">Factibilidad</a>
          <a className="header-cta" href="#solicitud">Comenzar <ArrowRight /></a>
        </nav>
      </header>

      <section className="hero" id="inicio">
        <div className="hero-copy">
          <p className="eyebrow"><Wifi /> Conectividad que llega más lejos</p>
          <h1>Fibra óptica para hogares y <em>negocios.</em></h1>
          <p className="hero-lead">Wordtec realiza instalaciones de fibra óptica a nivel nacional. Completa tus datos y revisaremos si el servicio puede llegar a tu dirección.</p>
          <div className="hero-actions">
            <a className="button button-primary" href="#solicitud">Comprobar factibilidad <ArrowRight /></a>
            <a className="button button-secondary" href="#como-funciona">Ver el proceso</a>
          </div>
          <div className="hero-trust"><span><Timer /> Respuesta estimada: <strong>5 minutos</strong></span><span><ShieldCheck /> Datos tratados de forma privada</span></div>
        </div>
        <div className="hero-visual" aria-label="Ilustración de conexión de fibra óptica">
          <div className="signal-orbit orbit-one" /><div className="signal-orbit orbit-two" />
          <div className="network-card"><div className="network-top"><span className="status-dot" /> RED WORDTEC <span>01</span></div><div className="network-core"><Network /><strong>FIBRA</strong><small>conexión estable</small></div><div className="network-lines"><span /><span /><span /></div><div className="network-bottom"><MapPin /> Venezuela <b>24/7</b></div></div>
        </div>
      </section>

      <section className="metrics-strip">
        <div><strong>Nacional</strong><span>Instalaciones en Venezuela</span></div>
        <div><strong>5 min</strong><span>Tiempo estimado de respuesta</span></div>
        <div><strong>1 solicitud</strong><span>Para revisar tu dirección</span></div>
      </section>

      <section className="process-section" id="como-funciona">
        <div className="section-heading"><div><p className="eyebrow"><ClipboardCheck /> Proceso simple</p><h2>De la consulta a la conexión.</h2></div><p>La información se revisa para confirmar la disponibilidad técnica y comercial del servicio en tu zona.</p></div>
        <div className="process-grid">
          <article><span>01</span><MapPin /><h3>Indica tu dirección</h3><p>Cuéntanos dónde quieres instalar el servicio y si es para tu hogar o negocio.</p></article>
          <article><span>02</span><ShieldCheck /><h3>Revisamos la zona</h3><p>El equipo comercial valida la cobertura y la factibilidad de instalación.</p></article>
          <article><span>03</span><CheckCircle2 /><h3>Recibes respuesta</h3><p>Wordtec te contacta aproximadamente en 5 minutos para continuar.</p></article>
        </div>
      </section>

      <section className="request-section" id="solicitud">
        <div className="request-intro"><p className="eyebrow"><Network /> Consulta de factibilidad</p><h2>¿Podemos instalar fibra en tu dirección?</h2><p>Completa el formulario. La información se utilizará exclusivamente para revisar la posibilidad de ofrecerte el servicio y contactarte.</p><div className="private-note"><LockKeyhole /><div><strong>Formulario privado</strong><span>La foto de tu cédula se almacenará únicamente en el sistema privado de Wordtec cuando la base esté conectada.</span></div></div></div>
        <div className="form-card">
          {submitted ? (
            <div className="success-state" id="respuesta">
              <div className="success-icon"><CheckCircle2 /></div>
              <p className="eyebrow">Solicitud recibida</p>
              <h3>Estamos revisando tu dirección.</h3>
              <p>Tu número de solicitud es <strong>{requestId}</strong>. Wordtec responderá aproximadamente en <strong>5 minutos</strong> por el medio de contacto indicado.</p>
              <div className="live-status" role="status" aria-live="polite">
                <span>Estado actual</span>
                <strong>{currentStatus}</strong>
                <small>Esta pantalla se actualiza automáticamente.</small>
              </div>
              <div className="success-actions">
                {whatsappLink && <a className="button button-primary" href={whatsappLink} target="_blank" rel="noreferrer">Abrir WhatsApp para enviar <ArrowRight /></a>}
                <button className="button button-secondary" type="button" onClick={() => { setSubmitted(false); setForm(initialForm); setIdFile(null); setLocation(null); setWhatsappLink(""); setErrors([]); setCurrentStatus("Nueva solicitud"); }}>Enviar otra solicitud</button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate>
              <div className="form-heading"><span>Solicitud comercial</span><small>Campos con * son obligatorios</small></div>
              {errors.length > 0 && <div className="form-errors" role="alert"><strong>Revisa estos datos:</strong><ul>{errors.map((error) => <li key={error}>{error}</li>)}</ul></div>}
              <div className="form-grid two-columns">
                <label>Nombre completo *<input value={form.fullName} onChange={(event) => updateField("fullName", event.target.value)} placeholder="Ej. María González" /></label>
                <label>Cédula *<input value={form.idNumber} onChange={(event) => updateField("idNumber", event.target.value)} placeholder="Ej. V-12.345.678" /></label>
                <label>Teléfono / WhatsApp *<input value={form.phone} onChange={(event) => updateField("phone", event.target.value)} placeholder="Ej. +58 412 000 0000" /></label>
                <label>Correo electrónico<input type="email" value={form.email} onChange={(event) => updateField("email", event.target.value)} placeholder="tu@correo.com" /></label>
              </div>
              <fieldset><legend>Tipo de cliente *</legend><div className="choice-row"><label className={form.customerType === "Hogar" ? "choice active" : "choice"}><input type="radio" name="customerType" checked={form.customerType === "Hogar"} onChange={() => updateField("customerType", "Hogar")} /> Hogar</label><label className={form.customerType === "Negocio" ? "choice active" : "choice"}><input type="radio" name="customerType" checked={form.customerType === "Negocio"} onChange={() => updateField("customerType", "Negocio")} /> Negocio</label></div></fieldset>
              <div className="form-grid two-columns">
                <label>Estado *<select value={form.state} onChange={(event) => updateField("state", event.target.value)}><option value="">Selecciona un estado</option>{states.map((state) => <option value={state} key={state}>{state}</option>)}</select></label>
                <label>Municipio<input value={form.municipality} onChange={(event) => updateField("municipality", event.target.value)} placeholder="Ej. Baruta" /></label>
                <label>Parroquia<input value={form.parish} onChange={(event) => updateField("parish", event.target.value)} placeholder="Ej. Nuestra Señora del Rosario" /></label>
                <label>Dirección de instalación *<input value={form.address} onChange={(event) => updateField("address", event.target.value)} placeholder="Urbanización, calle, número, referencia" /></label>
              </div>
              <div className="location-field">
                <div className="location-heading"><span>Ubicación aproximada *</span><small>No necesitamos tu ubicación exacta</small></div>
                <div className="map-wrapper">
                  <MapContainer className="location-map" center={caracasCenter} zoom={11} scrollWheelZoom>
                    <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                    <MapSearch onSelect={setLocation} />
                    <LocationPicker position={location} onChange={setLocation} />
                  </MapContainer>
                  {!location && <div className="map-hint"><MapPin /> Haz clic o mueve el mapa para marcar tu zona</div>}
                </div>
                <small className="location-caption">Puedes tocar un punto del mapa o arrastrar el marcador. Solo se usará para la revisión de factibilidad.</small>
              </div>
              <label className="file-label">Foto de la cédula *<span className="file-drop"><UploadCloud /><span>{idFile ? idFile.name : "Haz clic para adjuntar una imagen"}<small>JPG, PNG o WEBP · máximo 5 MB</small></span><input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => setIdFile(event.target.files?.[0] ?? null)} /></span></label>
              <label className="consent"><input type="checkbox" checked={form.consent} onChange={(event) => updateField("consent", event.target.checked)} /><span>Acepto que Wordtec utilice mis datos y la imagen de mi cédula únicamente para revisar la factibilidad, contactarme y gestionar la solicitud. *</span></label>
              <p className="demo-warning"><FileImage /> Versión inicial: la conexión segura con la base privada se activará antes de recibir solicitudes reales.</p>
              <button className="button button-primary submit-button" type="submit" disabled={saving}>{saving ? "Guardando solicitud…" : "Enviar solicitud de factibilidad"} <ArrowRight /></button>
            </form>
          )}
        </div>
      </section>

      <section className="coverage-section"><div className="coverage-card"><div><p className="eyebrow"><MapPin /> Cobertura nacional</p><h2>Una red pensada para crecer contigo.</h2><p>Wordtec coordina instalaciones de fibra óptica en todo el territorio nacional. La disponibilidad depende de la infraestructura y la ruta técnica de cada dirección.</p></div><div className="coverage-stats"><span><Wifi /><strong>Fibra óptica</strong><small>Internet estable</small></span><span><Users /><strong>Hogares y negocios</strong><small>Soluciones a medida</small></span><span><Timer /><strong>Respuesta rápida</strong><small>En aproximadamente 5 min</small></span></div></div></section>

      <footer><div className="brand"><span className="brand-mark"><img src="/wordtec-logo.png" alt="" /></span><span><strong>Wordtec</strong><small>Fibra óptica · Venezuela</small></span></div><p className="footer-partner"><strong>Aliados de FullData Comunicaciones</strong><small>WORDTEC, C.A. · RIF J506574322</small></p><span>© 2026 Wordtec</span></footer>
    </main>
  );
}
