import { useAuth } from "../context/AuthContext.jsx";
import "./UserDashboard.css";

/** Imagen estática: client/public/images/drone-hero.jpg */
export const DRONE_HERO_SRC = "/images/drone-hero.jpg";

const STEPS = [
  {
    n: 1,
    title: "Inicia sesión",
    text: "Entra con tu cuenta del ITL (estudiante, docente o usuario autorizado).",
  },
  {
    n: 2,
    title: "Abre Solicitar envío",
    text: "En el menú lateral elige la sección de solicitudes según tu rol.",
  },
  {
    n: 3,
    title: "Elige origen y destino",
    text: "Selecciona las estaciones del campus (edificios) donde se recoge y entrega el paquete.",
  },
  {
    n: 4,
    title: "Describe el paquete",
    text: "Indica contenido, peso máximo permitido y datos del solicitante si aplica.",
  },
  {
    n: 5,
    title: "Envía la solicitud",
    text: "El operador recibirá tu pedido, preparará el paquete y asignará un dron.",
  },
  {
    n: 6,
    title: "Sigue el recorrido",
    text: "En Monitoreo verás el mapa, la ruta y el avance del dron en tiempo real.",
  },
  {
    n: 7,
    title: "Historial y entrega",
    text: "En Historial consulta el estado, fotos de recogida/entrega y confirma cuando recibas el paquete.",
  },
];

export function UserDashboard() {
  const { user } = useAuth();

  return (
    <main className="page user-dashboard">
      <section className="user-dashboard__hero panel">
        <div className="user-dashboard__hero-media">
          <img
            src={DRONE_HERO_SRC}
            alt="Dron Aero-Laguna en el campus del ITL"
            className="user-dashboard__hero-img"
            onError={(e) => {
              e.currentTarget.classList.add("user-dashboard__hero-img--missing");
              e.currentTarget.alt = "Coloca drone-hero.jpg en client/public/images/";
            }}
          />
        </div>
        <div className="user-dashboard__hero-text">
          <h1>Bienvenido a Aero-Laguna</h1>
          <p className="user-dashboard__lead">
            Envía documentos y paquetes entre edificios del campus con drones. Aquí te explicamos cómo solicitar
            un envío paso a paso.
          </p>
          <p className="hint">
            Hola, <strong>{user?.name}</strong> · rol <strong>{user?.role}</strong>
          </p>
        </div>
      </section>

      <section className="panel user-dashboard__steps">
        <h2>¿Cómo solicitar un envío?</h2>
        <ol className="user-dashboard__steps-list">
          {STEPS.map((step) => (
            <li key={step.n} className="user-dashboard__step">
              <span className="user-dashboard__step-num">{step.n}</span>
              <div>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="panel user-dashboard__note">
        <h2>Importante</h2>
        <ul className="user-dashboard__bullets">
          <li>El operador puede rechazar envíos que no cumplan peso o políticas del campus.</li>
          <li>Recibirás avisos cuando tu paquete esté en ruta o haya sido entregado.</li>
          <li>Las fotos de recogida y entrega quedan registradas para tu consulta en el historial.</li>
        </ul>
      </section>
    </main>
  );
}
