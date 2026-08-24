import { Link } from 'react-router-dom';
import RouteAnimation from '../components/landing/RouteAnimation';

const STEPS = [
  {
    n: '01',
    title: 'Place the order',
    body: 'Enter pickup and drop addresses, package dimensions and weight. The charge is calculated instantly from zone, volumetric weight and order type — shown before you confirm.',
  },
  {
    n: '02',
    title: 'Get assigned',
    body: 'An agent covering the pickup zone is matched automatically, balanced by current workload — or an admin can assign one manually in a click.',
  },
  {
    n: '03',
    title: 'Track to delivery',
    body: 'Every status change — picked up, in transit, out for delivery — is logged with a timestamp and notified by email, right up to the door.',
  },
];

const VISION_POINTS = [
  {
    title: 'Pricing that shows its work',
    body: 'Volumetric weight, zone type, and COD surcharge — every charge is broken down before it\'s confirmed, and every rate lives in an admin-editable card, never hardcoded.',
  },
  {
    title: 'Routing grounded in real zones',
    body: 'Pickup and drop addresses resolve to admin-defined zones by pincode, so intra- and inter-zone pricing and assignment are always deterministic.',
  },
  {
    title: 'An audit trail that never rewrites itself',
    body: 'Every status change is a new, timestamped, attributed record — never an overwrite. What happened to an order is always fully reconstructable.',
  },
  {
    title: 'Failure has a next step',
    body: 'A failed delivery isn\'t a dead end — the customer reschedules, and the system re-assigns automatically into the same zone for a second attempt.',
  },
];

const Landing = () => (
  <div>
    {/* ============ HERO ============ */}
    <section className="container" style={{ paddingTop: 64, paddingBottom: 40 }}>
      <div className="hero-grid" style={{ display: 'grid', gridTemplateColumns: '1.05fr 0.95fr', gap: 48, alignItems: 'center' }}>
        <div>
          <span className="eyebrow">Last-mile delivery, tracked end to end</span>
          <h1 style={{ fontSize: 48, marginTop: 14, maxWidth: 520 }}>
            Every parcel, priced fairly and <span style={{ color: 'var(--color-accent)' }}>tracked precisely</span>.
          </h1>
          <p style={{ fontSize: 17, maxWidth: 480, marginTop: 4 }}>
            Place an order and see the exact charge before you confirm. Watch it move
            through pickup, transit, and delivery — with an agent assigned automatically
            to your zone, and an email at every step.
          </p>
          <div style={{ display: 'flex', gap: 12, marginTop: 28, flexWrap: 'wrap' }}>
            <Link to="/register" className="btn btn-primary">Ship your first order</Link>
            <Link to="/apply-agent" className="btn btn-outline">Deliver with us</Link>
          </div>
        </div>
        <div className="card" style={{ padding: 24, background: 'var(--color-surface)' }}>
          <RouteAnimation />
        </div>
      </div>
    </section>

    {/* ============ HOW IT WORKS ============ */}
    <section id="how-it-works" className="container" style={{ padding: '72px 24px' }}>
      <span className="eyebrow">The order lifecycle</span>
      <h2 style={{ fontSize: 30, marginTop: 10, marginBottom: 40, maxWidth: 480 }}>
        Three steps, from checkout to your doorstep.
      </h2>
      <div className="steps-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 24 }}>
        {STEPS.map((step) => (
          <div key={step.n} className="card" style={{ padding: 26 }}>
            <span className="mono" style={{ color: 'var(--color-teal)', fontSize: 13, fontWeight: 500 }}>{step.n}</span>
            <h3 style={{ fontSize: 19, marginTop: 10 }}>{step.title}</h3>
            <p style={{ fontSize: 14, margin: 0 }}>{step.body}</p>
          </div>
        ))}
      </div>
    </section>

    {/* ============ VISION ============ */}
    <section id="vision" style={{ background: 'var(--color-surface)', borderTop: '1px solid var(--color-border)', borderBottom: '1px solid var(--color-border)' }}>
      <div className="container" style={{ padding: '72px 24px' }}>
        <span className="eyebrow">Why we built this</span>
        <h2 style={{ fontSize: 30, marginTop: 10, marginBottom: 16, maxWidth: 560 }}>
          Logistics software should never make you guess.
        </h2>
        <p style={{ maxWidth: 640, fontSize: 15, marginBottom: 44 }}>
          Every rate, every assignment, and every status change should be traceable to a
          reason — not a black box. Lastmile is built around that idea: configuration is
          visible and editable, pricing is shown before it's charged, and history is
          permanent.
        </p>
        <div className="vision-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 20 }}>
          {VISION_POINTS.map((point) => (
            <div key={point.title} style={{ display: 'flex', gap: 16 }}>
              <div style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--color-accent)', marginTop: 8, flexShrink: 0 }} />
              <div>
                <h3 style={{ fontSize: 16, marginBottom: 6 }}>{point.title}</h3>
                <p style={{ fontSize: 14, margin: 0 }}>{point.body}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>

    {/* ============ CTA STRIP ============ */}
    <section className="container" style={{ padding: '64px 24px', textAlign: 'center' }}>
      <h2 style={{ fontSize: 26, marginBottom: 8 }}>Ready to ship?</h2>
      <p style={{ marginBottom: 24 }}>Create an account and see your first charge preview in under a minute.</p>
      <Link to="/register" className="btn btn-primary">Get started free</Link>
    </section>
  </div>
);

export default Landing;