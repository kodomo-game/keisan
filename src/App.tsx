import { useEffect, useMemo, useReducer } from 'react';
import { appReducer, initialAppState } from './app/appReducer';
import { defaultRng } from './logic/rng';
import type { Rng } from './logic/types';
import { LevelSelectScreen } from './screens/LevelSelectScreen';
import { QuizScreen } from './screens/QuizScreen';
import { RewardGameScreen } from './screens/RewardGameScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { StartScreen } from './screens/StartScreen';
import { createPointStorage, type PointStorage } from './storage/pointStorage';

interface AppProps {
  /** テストで差し替えられるようにする */
  storage?: PointStorage;
  rng?: Rng;
}

export default function App({ storage: givenStorage, rng = defaultRng }: AppProps) {
  const storage = useMemo(() => givenStorage ?? createPointStorage(), [givenStorage]);
  const [state, dispatch] = useReducer(appReducer, undefined, () => initialAppState(storage.load().points));

  useEffect(() => {
    storage.save({ version: 1, points: state.points });
  }, [storage, state.points]);

  switch (state.screen) {
    case 'level':
      if (state.operation === null) break;
      return (
        <LevelSelectScreen
          operation={state.operation}
          points={state.points}
          onSelectLevel={(level) => dispatch({ type: 'SELECT_LEVEL', level })}
          onBack={() => dispatch({ type: 'BACK_TO_START' })}
          onStartReward={() => dispatch({ type: 'START_REWARD' })}
        />
      );
    case 'quiz':
      if (state.operation === null || state.level === null) break;
      return (
        <QuizScreen
          operation={state.operation}
          level={state.level}
          points={state.points}
          rng={rng}
          onEarnPoints={(points) => dispatch({ type: 'EARN_POINTS', points })}
          onBack={() => dispatch({ type: 'BACK_TO_LEVEL' })}
        />
      );
    case 'reward':
      return <RewardGameScreen rng={rng} onBack={() => dispatch({ type: 'BACK_TO_LEVEL' })} />;
    case 'settings':
      return (
        <SettingsScreen
          points={state.points}
          isPersistent={storage.isPersistent()}
          onReset={() => dispatch({ type: 'RESET_POINTS' })}
          onBack={() => dispatch({ type: 'BACK_TO_START' })}
        />
      );
  }
  return (
    <StartScreen
      onSelectOperation={(operation) => dispatch({ type: 'SELECT_OPERATION', operation })}
      onOpenSettings={() => dispatch({ type: 'OPEN_SETTINGS' })}
    />
  );
}
