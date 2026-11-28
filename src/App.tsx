import { useEffect, useMemo, useReducer } from 'react';
import { appReducer, currentProfile, initialAppState } from './app/appReducer';
import { canAddProfile, findProfile, suggestIcon } from './logic/profileService';
import { defaultRng } from './logic/rng';
import type { Rng } from './logic/types';
import { BurgerShopScreen } from './screens/BurgerShopScreen';
import { FishingScreen } from './screens/FishingScreen';
import { LevelSelectScreen } from './screens/LevelSelectScreen';
import { ProfileEditScreen } from './screens/ProfileEditScreen';
import { ProfileSelectScreen } from './screens/ProfileSelectScreen';
import { QuizScreen } from './screens/QuizScreen';
import { RewardGameScreen } from './screens/RewardGameScreen';
import { RewardSelectScreen } from './screens/RewardSelectScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { SoccerScreen } from './screens/SoccerScreen';
import { StartScreen } from './screens/StartScreen';
import { createPointStorage, type PointStorage } from './storage/pointStorage';

interface AppProps {
  /** テストで差し替えられるようにする */
  storage?: PointStorage;
  rng?: Rng;
}

export default function App({ storage: givenStorage, rng = defaultRng }: AppProps) {
  const storage = useMemo(() => givenStorage ?? createPointStorage(), [givenStorage]);
  const [state, dispatch] = useReducer(appReducer, undefined, () => initialAppState(storage.load()));

  useEffect(() => {
    storage.save(state.data);
  }, [storage, state.data]);

  if (state.screen === 'profileEdit') {
    const editing = state.editingId === null ? undefined : findProfile(state.data, state.editingId);
    return (
      <ProfileEditScreen
        // 作る・かえるを切り替えたとき、入力欄を初期値からやり直す
        key={state.editingId ?? 'new'}
        mode={editing ? 'edit' : 'create'}
        initialName={editing?.name ?? ''}
        initialIcon={editing?.icon ?? suggestIcon(state.data)}
        canCancel={state.data.profiles.length > 0}
        onSave={(name, icon) => dispatch({ type: 'SAVE_PROFILE', name, icon })}
        onCancel={() => dispatch({ type: 'CANCEL_EDIT_PROFILE' })}
      />
    );
  }

  const profile = currentProfile(state);
  if (!profile) {
    // 「だれが つかう？」画面。なまえを選んでいないのに先の画面になったときも、ここに戻す
    return (
      <ProfileSelectScreen
        profiles={state.data.profiles}
        canAdd={canAddProfile(state.data)}
        onSelect={(id) => dispatch({ type: 'SELECT_PROFILE', id })}
        onAdd={() => dispatch({ type: 'OPEN_NEW_PROFILE' })}
      />
    );
  }

  switch (state.screen) {
    case 'level':
      if (state.operation === null) break;
      return (
        <LevelSelectScreen
          operation={state.operation}
          points={profile.points}
          onSelectLevel={(level) => dispatch({ type: 'SELECT_LEVEL', level })}
          onBack={() => dispatch({ type: 'BACK_TO_START' })}
          onOpenRewardSelect={() => dispatch({ type: 'OPEN_REWARD_SELECT' })}
        />
      );
    case 'quiz':
      if (state.operation === null || state.level === null) break;
      return (
        <QuizScreen
          operation={state.operation}
          level={state.level}
          points={profile.points}
          rng={rng}
          onEarnPoints={(points) => dispatch({ type: 'EARN_POINTS', points })}
          onBack={() => dispatch({ type: 'BACK_TO_LEVEL' })}
        />
      );
    case 'rewardSelect':
      return (
        <RewardSelectScreen
          points={profile.points}
          best={profile.best}
          onStart={(game) => dispatch({ type: 'START_REWARD', game })}
          onBack={() => dispatch({ type: 'BACK_TO_LEVEL' })}
        />
      );
    case 'reward':
      if (state.rewardGame === 'fishing') {
        return (
          <FishingScreen
            best={profile.best.fishing}
            rng={rng}
            onFinish={(score) => dispatch({ type: 'RECORD_SCORE', game: 'fishing', score })}
            onBack={() => dispatch({ type: 'BACK_TO_LEVEL' })}
          />
        );
      }
      if (state.rewardGame === 'soccer') {
        return (
          <SoccerScreen
            best={profile.best.soccer}
            rng={rng}
            onFinish={(score) => dispatch({ type: 'RECORD_SCORE', game: 'soccer', score })}
            onBack={() => dispatch({ type: 'BACK_TO_LEVEL' })}
          />
        );
      }
      if (state.rewardGame === 'burger') {
        return <BurgerShopScreen rng={rng} onBack={() => dispatch({ type: 'BACK_TO_LEVEL' })} />;
      }
      return <RewardGameScreen rng={rng} onBack={() => dispatch({ type: 'BACK_TO_LEVEL' })} />;
    case 'settings':
      return (
        <SettingsScreen
          profile={profile}
          isPersistent={storage.isPersistent()}
          onReset={() => dispatch({ type: 'RESET_POINTS' })}
          onEditProfile={() => dispatch({ type: 'OPEN_EDIT_PROFILE' })}
          onDeleteProfile={() => dispatch({ type: 'DELETE_PROFILE' })}
          onBack={() => dispatch({ type: 'BACK_TO_START' })}
        />
      );
  }
  return (
    <StartScreen
      profile={profile}
      onSwitchProfile={() => dispatch({ type: 'SWITCH_PROFILE' })}
      onSelectOperation={(operation) => dispatch({ type: 'SELECT_OPERATION', operation })}
      onOpenSettings={() => dispatch({ type: 'OPEN_SETTINGS' })}
    />
  );
}
