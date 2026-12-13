import { useState } from 'react';
import { levels } from '../levels';
import { LevelScreen } from './LevelScreen';
import { LevelSelect } from './LevelSelect';
import '../theme/tokens.css';
import './styles.css';

export function App() {
  const [current, setCurrent] = useState<string | null>(null);
  const level = levels.find((l) => l.id === current);
  if (level) return <LevelScreen key={level.id} level={level} onExit={() => setCurrent(null)} />;
  return <LevelSelect levels={levels} onPick={setCurrent} />;
}
