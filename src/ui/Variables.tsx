import s from "./Book.module.css";

export function Ticket({ energy = 70 }: { energy?: number }) {
  return (
    <div className={s.passenger} aria-live="polite">
      <span>Сведения о пассажире</span>
      <strong>Йес</strong>{" "}
      <span>Энергия&#x3000;70{energy === 80 && <b> → 80</b>}</span>
      <div className={s.gauge}>
        <i style={{ width: energy + "%" }} />
      </div>
    </div>
  );
}
