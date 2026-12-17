export default function CoachesPage() {
  return (
    <>
      <h1>Find a Coach</h1>
      <section className="panel">
        <h2>Coach directory</h2>
        <p>A verified coach directory is not enabled yet. No unverified coach listings are shown.</p>
        <form action="/discover" className="auth-form">
          <label>Search by discipline
            <select name="q" defaultValue="dressage">
              <option value="dressage">Dressage</option>
              <option value="show-jumping">Show jumping</option>
              <option value="eventing">Eventing</option>
              <option value="polo">Polo</option>
            </select>
          </label>
          <button className="button dark" type="submit">Search disciplines</button>
        </form>
      </section>
    </>
  );
}
