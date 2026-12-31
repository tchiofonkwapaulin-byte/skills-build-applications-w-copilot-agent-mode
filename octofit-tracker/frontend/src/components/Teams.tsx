import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';

type Team = { name: string; mascot?: string; members?: string[] };

export default function Teams() {
  const [teams, setTeams] = useState<Team[] | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    getJson<{ teams: Team[] }>('/api/teams')
      .then((data) => setTeams(data.teams))
      .catch((requestError: unknown) => setError(requestError instanceof Error ? requestError.message : 'Unable to load teams'));
  }, []);

  return (
    <section>
      <h2>Teams</h2>
      {error ? <div role="alert">Unable to load teams: {error}</div>
        : teams === null ? <p role="status">Loading teams...</p>
        : teams.length === 0 ? <p>No teams found.</p>
        : <ul>{teams.map((team, index) => (
          <li key={index}>{team.name}{team.mascot ? ` - ${team.mascot}` : ''}</li>
        ))}</ul>}
    </section>
  );
}
