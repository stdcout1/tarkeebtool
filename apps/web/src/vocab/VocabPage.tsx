import { Link, useParams } from 'react-router';
import shell from '../app/Shell.module.css';

const TITLES: Record<string, string> = { isms: 'Isms', verbs: 'Verbs', particles: 'Particles' };

/** Placeholder until the vocab milestone. */
export function VocabPage() {
  const { bank = 'isms' } = useParams();
  return (
    <main className={shell.workspace}>
      <div className={shell.message}>
        <h1>Vocab bank: {TITLES[bank] ?? bank}</h1>
        <p>
          Not built yet. <Link to="/">Back to the editor</Link>
        </p>
      </div>
    </main>
  );
}
