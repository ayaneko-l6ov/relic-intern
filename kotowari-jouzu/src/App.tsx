import { useCallback, useEffect, useReducer, useRef, useState, type ReactNode } from 'react';
import { AppHeader } from './components/AppHeader';
import { canAdjustWith, messageGenerator } from './lib/generator';
import { AdjustScreen } from './screens/AdjustScreen';
import { FeelingScreen } from './screens/FeelingScreen';
import { HomeScreen } from './screens/HomeScreen';
import { RelationScreen } from './screens/RelationScreen';
import { ResultScreen } from './screens/ResultScreen';
import type {
  AdjustAction,
  FeelingId,
  GenerationResult,
  MessageInput,
  PurposeId,
  RelationId,
  StepIndex,
  Suggestion,
} from './types';

interface EditState {
  /** 調整のもとになっている文章（トーン情報つき） */
  current: Suggestion;
  /** 画面に表示している文章（手で書き換えた内容を含む） */
  text: string;
  /** 「元に戻す」用の履歴 */
  history: { suggestion: Suggestion; text: string }[];
}

interface State {
  step: StepIndex;
  direction: 1 | -1;
  maxReached: StepIndex;
  purpose?: PurposeId;
  relation?: RelationId;
  feelings: FeelingId[];
  freeText: string;
  result?: GenerationResult;
  /** 結果を作ったときの入力（入力が変わったら作り直す） */
  resultKey?: string;
  edit?: EditState;
}

type Action =
  | { type: 'go'; step: StepIndex }
  | { type: 'purpose'; purpose: PurposeId }
  | { type: 'relation'; relation: RelationId }
  | { type: 'toggleFeeling'; id: FeelingId }
  | { type: 'freeText'; text: string }
  | { type: 'result'; result: GenerationResult; key: string }
  | { type: 'startEdit'; suggestion: Suggestion }
  | { type: 'editText'; text: string }
  | { type: 'adjusted'; suggestion: Suggestion }
  | { type: 'undo' }
  | { type: 'restart' };

const initialState: State = { step: 0, direction: 1, maxReached: 0, feelings: [], freeText: '' };

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'go': {
      const maxReached = Math.max(state.maxReached, action.step) as StepIndex;
      return { ...state, step: action.step, direction: action.step >= state.step ? 1 : -1, maxReached };
    }
    case 'purpose': {
      // 目的を変えたら、目的ごとに違う「気持ち」の選択は引き継がない
      const changed = state.purpose !== action.purpose;
      return {
        ...state,
        purpose: action.purpose,
        feelings: changed ? [] : state.feelings,
        freeText: changed ? '' : state.freeText,
        maxReached: changed ? 1 : state.maxReached,
        edit: changed ? undefined : state.edit,
        step: 1,
        direction: 1,
      };
    }
    case 'relation':
      return { ...state, relation: action.relation };
    case 'toggleFeeling': {
      const has = state.feelings.includes(action.id);
      return { ...state, feelings: has ? state.feelings.filter((f) => f !== action.id) : [...state.feelings, action.id] };
    }
    case 'freeText':
      return { ...state, freeText: action.text };
    case 'result':
      return { ...state, result: action.result, resultKey: action.key, edit: undefined, maxReached: 3 };
    case 'startEdit':
      return {
        ...state,
        edit: { current: action.suggestion, text: action.suggestion.text, history: [] },
        step: 4,
        direction: 1,
        maxReached: 4,
      };
    case 'editText':
      return state.edit ? { ...state, edit: { ...state.edit, text: action.text } } : state;
    case 'adjusted':
      if (!state.edit) return state;
      return {
        ...state,
        edit: {
          current: action.suggestion,
          text: action.suggestion.text,
          history: [...state.edit.history, { suggestion: state.edit.current, text: state.edit.text }],
        },
      };
    case 'undo': {
      const edit = state.edit;
      if (!edit) return state;
      // 手で書き換えていれば、まずその書き換えを取り消す
      if (edit.text !== edit.current.text) return { ...state, edit: { ...edit, text: edit.current.text } };
      const prev = edit.history.at(-1);
      if (!prev) return state;
      return { ...state, edit: { current: prev.suggestion, text: prev.text, history: edit.history.slice(0, -1) } };
    }
    case 'restart':
      return { ...initialState, direction: -1 };
  }
}

const inputKey = (input: MessageInput) => JSON.stringify(input);

export default function App() {
  const [state, dispatch] = useReducer(reducer, initialState);
  const [adjusting, setAdjusting] = useState(false);
  /** 調整でAIが使えず定型文に切り替えたときのお知らせ */
  const [adjustNotice, setAdjustNotice] = useState<string>();
  const mainRef = useRef<HTMLElement>(null);
  const isFirstRender = useRef(true);

  const input: MessageInput | undefined =
    state.purpose && state.relation
      ? { purpose: state.purpose, relation: state.relation, feelings: state.feelings, freeText: state.freeText.trim() }
      : undefined;
  const currentKey = input ? inputKey(input) : undefined;
  // 提案画面で、まだ今の入力に対する結果がない間は「考えています」を表示する
  const showLoading = state.step === 3 && state.resultKey !== currentKey;

  const go = useCallback((step: StepIndex) => dispatch({ type: 'go', step }), []);

  // 画面が変わったら先頭へスクロールし、見出しにフォーカスを移す（読み上げ対応）
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
    const heading = mainRef.current?.querySelector<HTMLElement>('[data-step-heading]');
    heading?.focus({ preventScroll: true });
  }, [state.step, showLoading]);

  // 提案画面に来たとき、入力が前回と違えば文章を作り直す
  useEffect(() => {
    if (state.step !== 3 || !currentKey || state.resultKey === currentKey) return;
    const requestInput = JSON.parse(currentKey) as MessageInput;
    let cancelled = false;
    messageGenerator.generate(requestInput).then((result) => {
      if (!cancelled) dispatch({ type: 'result', result, key: currentKey });
    });
    return () => {
      cancelled = true;
    };
  }, [state.step, currentKey, state.resultKey]);

  const handleAdjust = async (action: AdjustAction) => {
    if (!input || !state.edit) return;
    setAdjusting(true);
    try {
      const next = await messageGenerator.adjust(input, state.edit.current, action, state.edit.text);
      setAdjustNotice(next?.notice);
      if (next) dispatch({ type: 'adjusted', suggestion: next });
    } finally {
      setAdjusting(false);
    }
  };

  const restart = () => dispatch({ type: 'restart' });

  let screen: ReactNode = null;
  switch (state.step) {
    case 0:
      screen = <HomeScreen selected={state.purpose} onSelect={(purpose) => dispatch({ type: 'purpose', purpose })} />;
      break;
    case 1:
      screen = (
        <RelationScreen
          selected={state.relation}
          onSelect={(relation) => dispatch({ type: 'relation', relation })}
          onBack={() => go(0)}
          onNext={() => state.relation && go(2)}
        />
      );
      break;
    case 2:
      screen = state.purpose ? (
        <FeelingScreen
          purpose={state.purpose}
          feelings={state.feelings}
          freeText={state.freeText}
          onToggle={(id) => dispatch({ type: 'toggleFeeling', id })}
          onFreeText={(text) => dispatch({ type: 'freeText', text })}
          onBack={() => go(1)}
          onNext={() => state.feelings.length > 0 && go(3)}
        />
      ) : null;
      break;
    case 3:
      screen = input ? (
        <ResultScreen
          input={input}
          result={state.result}
          loading={showLoading}
          onEdit={(suggestion) => {
            setAdjustNotice(undefined);
            dispatch({ type: 'startEdit', suggestion });
          }}
          onBack={() => go(2)}
          onRestart={restart}
        />
      ) : null;
      break;
    case 4: {
      const edit = state.edit;
      screen = edit ? (
        <AdjustScreen
          suggestion={edit.current}
          text={edit.text}
          edited={edit.text !== edit.current.text}
          busy={adjusting}
          notice={adjustNotice}
          canUndo={edit.history.length > 0 || edit.text !== edit.current.text}
          canAdjust={(action) =>
            input ? canAdjustWith(input, edit.current, action) : messageGenerator.canAdjust(edit.current, action)
          }
          onText={(text) => dispatch({ type: 'editText', text })}
          onAdjust={handleAdjust}
          onUndo={() => dispatch({ type: 'undo' })}
          onBack={() => go(3)}
          onRestart={restart}
        />
      ) : null;
      break;
    }
  }

  // 必須項目が欠けたまま先のステップに来た場合はホームへ戻す（念のための保護）
  const missing = screen === null;
  useEffect(() => {
    if (missing) dispatch({ type: 'go', step: 0 });
  }, [missing]);

  // 必須項目が揃っていない段階では、進行状況から先のステップへ飛べないようにする
  const maxReached: StepIndex = !state.purpose
    ? 0
    : !state.relation
      ? (Math.min(state.maxReached, 1) as StepIndex)
      : state.feelings.length === 0
        ? (Math.min(state.maxReached, 2) as StepIndex)
        : !state.edit
          ? (Math.min(state.maxReached, 3) as StepIndex)
          : state.maxReached;

  return (
    <div className="app">
      <AppHeader step={state.step} maxReached={maxReached} onJump={go} onHome={() => go(0)} />
      <main ref={mainRef} className="app-main">
        <div
          key={`${state.step}-${showLoading}`}
          className={`screen-wrap ${state.direction === 1 ? 'enter-forward' : 'enter-back'}`}
        >
          {screen}
        </div>
      </main>
      <footer className="app-footer">ことわり上手（プロトタイプ）。AIで作成するときは、入力内容が文章作成のためにGoogleのGemini APIへ送られます。</footer>
    </div>
  );
}
