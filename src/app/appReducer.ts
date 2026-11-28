import { addPoints, canPlayReward, consumeRewardCost, resetPoints } from '../logic/pointService';
import {
  addProfile,
  canAddProfile,
  deleteProfile,
  findProfile,
  recordBestScore,
  updateProfile,
  updateProfilePoints,
  validateName,
} from '../logic/profileService';
import type { Level, Operation, Profile, RewardGame, SavedData, ScoredGame, Screen } from '../logic/types';

export interface AppState {
  screen: Screen;
  operation: Operation | null;
  level: Level | null;
  /** 保存データ（なまえとポイント） */
  data: SavedData;
  /** いま選んでいるなまえ */
  currentId: number | null;
  /** なまえを作る・かえる画面で変えているなまえ（新しく作るときは null） */
  editingId: number | null;
  /** 遊んでいるごほうびゲーム */
  rewardGame: RewardGame | null;
}

export type AppAction =
  | { type: 'SELECT_OPERATION'; operation: Operation }
  | { type: 'SELECT_LEVEL'; level: Level }
  | { type: 'EARN_POINTS'; points: number }
  | { type: 'BACK_TO_LEVEL' }
  | { type: 'BACK_TO_START' }
  | { type: 'OPEN_REWARD_SELECT' }
  | { type: 'START_REWARD'; game: RewardGame }
  | { type: 'RECORD_SCORE'; game: ScoredGame; score: number }
  | { type: 'OPEN_SETTINGS' }
  | { type: 'RESET_POINTS' }
  | { type: 'SELECT_PROFILE'; id: number }
  | { type: 'SWITCH_PROFILE' }
  | { type: 'OPEN_NEW_PROFILE' }
  | { type: 'OPEN_EDIT_PROFILE' }
  | { type: 'SAVE_PROFILE'; name: string; icon: string }
  | { type: 'CANCEL_EDIT_PROFILE' }
  | { type: 'DELETE_PROFILE' };

/** なまえの数で、最初に出す画面を決める（起動時と、なまえを消したあと） */
export function initialAppState(data: SavedData): AppState {
  const base = { operation: null, level: null, data, editingId: null, rewardGame: null };
  switch (data.profiles.length) {
    case 0:
      return { ...base, screen: 'profileEdit', currentId: null };
    case 1:
      return { ...base, screen: 'start', currentId: data.profiles[0].id };
    default:
      return { ...base, screen: 'profiles', currentId: null };
  }
}

export function currentProfile(state: AppState): Profile | undefined {
  return state.currentId === null ? undefined : findProfile(state.data, state.currentId);
}

/** いま選んでいるなまえのポイントを書き換える。選んでいなければ何もしない */
function updateCurrentPoints(state: AppState, update: (points: number) => number): AppState {
  if (!currentProfile(state) || state.currentId === null) return state;
  return { ...state, data: updateProfilePoints(state.data, state.currentId, update) };
}

function saveProfile(state: AppState, name: string, icon: string): AppState {
  if (validateName(name) !== null) return state;
  if (state.editingId === null) {
    if (!canAddProfile(state.data)) return state;
    const { data, id } = addProfile(state.data, name, icon);
    return { ...state, data, currentId: id, screen: 'start', operation: null, level: null };
  }
  const data = updateProfile(state.data, state.editingId, name, icon);
  return { ...state, data, editingId: null, screen: 'settings' };
}

export function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case 'SELECT_OPERATION':
      return { ...state, screen: 'level', operation: action.operation, level: null };
    case 'SELECT_LEVEL':
      if (state.operation === null) return state;
      return { ...state, screen: 'quiz', level: action.level };
    case 'EARN_POINTS':
      return updateCurrentPoints(state, (points) => addPoints(points, action.points));
    case 'BACK_TO_LEVEL':
      if (state.operation === null) return state;
      return { ...state, screen: 'level', level: null, rewardGame: null };
    case 'BACK_TO_START':
      return { ...state, screen: 'start', operation: null, level: null };
    case 'OPEN_REWARD_SELECT': {
      const profile = currentProfile(state);
      if (!profile || !canPlayReward(profile.points)) return state;
      return { ...state, screen: 'rewardSelect' };
    }
    case 'START_REWARD': {
      const profile = currentProfile(state);
      if (!profile || !canPlayReward(profile.points)) return state;
      return { ...updateCurrentPoints(state, consumeRewardCost), screen: 'reward', rewardGame: action.game };
    }
    case 'RECORD_SCORE':
      if (state.currentId === null) return state;
      return { ...state, data: recordBestScore(state.data, state.currentId, action.game, action.score) };
    case 'OPEN_SETTINGS':
      return { ...state, screen: 'settings' };
    case 'RESET_POINTS':
      return updateCurrentPoints(state, resetPoints);
    case 'SELECT_PROFILE':
      if (!findProfile(state.data, action.id)) return state;
      return { ...state, screen: 'start', currentId: action.id, operation: null, level: null };
    case 'SWITCH_PROFILE':
      return { ...state, screen: 'profiles', currentId: null, operation: null, level: null };
    case 'OPEN_NEW_PROFILE':
      if (!canAddProfile(state.data)) return state;
      return { ...state, screen: 'profileEdit', editingId: null };
    case 'OPEN_EDIT_PROFILE':
      if (!currentProfile(state)) return state;
      return { ...state, screen: 'profileEdit', editingId: state.currentId };
    case 'SAVE_PROFILE':
      return saveProfile(state, action.name, action.icon);
    case 'CANCEL_EDIT_PROFILE':
      if (state.editingId !== null) return { ...state, screen: 'settings', editingId: null };
      if (state.data.profiles.length === 0) return state;
      return { ...state, screen: 'profiles' };
    case 'DELETE_PROFILE':
      if (state.currentId === null) return state;
      return initialAppState(deleteProfile(state.data, state.currentId));
  }
}
