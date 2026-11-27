import { addPoints, canPlayReward, consumeRewardCost, resetPoints } from '../logic/pointService';
import type { Level, Operation, Screen } from '../logic/types';

export interface AppState {
  screen: Screen;
  operation: Operation | null;
  level: Level | null;
  points: number;
}

export type AppAction =
  | { type: 'SELECT_OPERATION'; operation: Operation }
  | { type: 'SELECT_LEVEL'; level: Level }
  | { type: 'EARN_POINTS'; points: number }
  | { type: 'BACK_TO_LEVEL' }
  | { type: 'BACK_TO_START' }
  | { type: 'START_REWARD' }
  | { type: 'OPEN_SETTINGS' }
  | { type: 'RESET_POINTS' };

export function initialAppState(points: number): AppState {
  return { screen: 'start', operation: null, level: null, points };
}

export function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case 'SELECT_OPERATION':
      return { ...state, screen: 'level', operation: action.operation, level: null };
    case 'SELECT_LEVEL':
      if (state.operation === null) return state;
      return { ...state, screen: 'quiz', level: action.level };
    case 'EARN_POINTS':
      return { ...state, points: addPoints(state.points, action.points) };
    case 'BACK_TO_LEVEL':
      if (state.operation === null) return state;
      return { ...state, screen: 'level', level: null };
    case 'BACK_TO_START':
      return initialAppState(state.points);
    case 'START_REWARD':
      if (!canPlayReward(state.points)) return state;
      return { ...state, screen: 'reward', points: consumeRewardCost(state.points) };
    case 'OPEN_SETTINGS':
      return { ...state, screen: 'settings' };
    case 'RESET_POINTS':
      return { ...state, points: resetPoints() };
  }
}
