
import React, { useState, useCallback, useEffect } from 'react';
import { calculateAmylaseActivity } from './utils/activityCalculator';

// 순위표 항목에 대한 타입 정의
interface LeaderboardEntry {
  name: string;
  score: number;
  time: number; // 초 단위
  attempts: number;
}

// 슬라이더 컴포넌트
interface SliderProps {
  label: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

const ControlSlider: React.FC<SliderProps> = ({ label, unit, min, max, step, value, onChange }) => (
  <div className="space-y-3">
    <label htmlFor={label} className="flex justify-between items-center font-medium text-lg text-gray-300">
      <span>{label}</span>
      <span className="text-cyan-400 font-mono text-xl bg-gray-900 px-3 py-1 rounded-md border border-gray-600">
        {value} {unit}
      </span>
    </label>
    <input
      id={label}
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={onChange}
      className="w-full h-3 bg-gray-700 rounded-lg appearance-none cursor-pointer range-lg accent-cyan-500"
    />
  </div>
);

// 결과 막대 그래프 컴포넌트
interface ActivityBarProps {
    activity: number | null;
}

const ActivityBar: React.FC<ActivityBarProps> = ({ activity }) => (
    <div className="w-full bg-gray-700 rounded-full h-10 border-2 border-gray-600 shadow-inner overflow-hidden">
      <div
        className="bg-gradient-to-r from-cyan-500 to-blue-500 h-full rounded-full flex items-center justify-center text-lg font-bold text-white transition-all duration-700 ease-out"
        style={{ width: `${activity ?? 0}%` }}
      >
        {activity !== null && activity > 10 && `${activity}%`}
      </div>
    </div>
);


const App: React.FC = () => {
  const [ph, setPh] = useState<number>(() => parseFloat((1 + Math.random() * 13).toFixed(1)));
  const [temperature, setTemperature] = useState<number>(() => 10 + Math.floor(Math.random() * 61));
  const [activity, setActivity] = useState<number | null>(null);
  const [isSimulating, setIsSimulating] = useState<boolean>(false);
  
  const [participantName, setParticipantName] = useState<string>('');
  const [isStarted, setIsStarted] = useState<boolean>(false);
  
  // 로컬 순위표 상태
  const [startTime, setStartTime] = useState<number>(0);
  const [attempts, setAttempts] = useState<number>(0);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);

  // 앱 마운트 시 localStorage에서 순위표 데이터 불러오기
  useEffect(() => {
    try {
      const savedLeaderboard = localStorage.getItem('amylaseLeaderboard');
      if (savedLeaderboard) {
        setLeaderboard(JSON.parse(savedLeaderboard));
      }
    } catch (error) {
      console.error('순위표 로딩 실패:', error);
      setLeaderboard([]);
    }
  }, []);

  const handleSimulation = useCallback(() => {
    setIsSimulating(true);
    setActivity(null);
    const currentAttempts = attempts + 1;
    setAttempts(currentAttempts);

    setTimeout(() => {
      const result = calculateAmylaseActivity(ph, temperature);
      setActivity(result);
      setIsSimulating(false);
      
      // 순위표 업데이트 로직
      const elapsedTime = Math.round((Date.now() - startTime) / 1000);
      const newLeaderboard = [...leaderboard];
      const playerIndex = newLeaderboard.findIndex(p => p.name === participantName);
      
      const currentBest = playerIndex > -1 ? newLeaderboard[playerIndex] : null;
      
      // 새 기록이 기존 기록보다 좋거나, 기록이 없을 경우 업데이트
      const shouldUpdate = 
        !currentBest || 
        result > currentBest.score ||
        (result === currentBest.score && elapsedTime < currentBest.time);
      
      if (shouldUpdate) {
          const newEntry: LeaderboardEntry = {
              name: participantName,
              score: result,
              time: elapsedTime,
              attempts: currentAttempts,
          };
          if (playerIndex > -1) {
              newLeaderboard[playerIndex] = newEntry;
          } else {
              newLeaderboard.push(newEntry);
          }
      }

      // 1. 점수(내림차순), 2. 시간(오름차순)으로 정렬
      newLeaderboard.sort((a, b) => {
        if (a.score !== b.score) return b.score - a.score;
        return a.time - b.time;
      });

      setLeaderboard(newLeaderboard);
      try {
        localStorage.setItem('amylaseLeaderboard', JSON.stringify(newLeaderboard));
      } catch (error) {
        console.error('순위표 저장 실패:', error);
      }
    }, 500);
  }, [ph, temperature, participantName, leaderboard, startTime, attempts]);

  const handleResetForNewAttempt = useCallback(() => {
    setPh(parseFloat((1 + Math.random() * 13).toFixed(1)));
    setTemperature(10 + Math.floor(Math.random() * 61));
    setActivity(null);
  }, []);
  
  const handleStartGame = (e: React.FormEvent) => {
    e.preventDefault();
    if (participantName.trim()) {
      setIsStarted(true);
      setStartTime(Date.now());
      setAttempts(0);
      setActivity(null);
      handleResetForNewAttempt(); // 시작 시 슬라이더 값 초기화
    }
  };

  const handleChangeParticipant = () => {
    setIsStarted(false);
    setParticipantName('');
  };

  const handleResetLeaderboard = () => {
    if (window.confirm('정말로 모든 순위 기록을 삭제하시겠습니까? 이 작업은 되돌릴 수 없습니다.')) {
      setLeaderboard([]);
      localStorage.removeItem('amylaseLeaderboard');
    }
  }

  // 참여자 이름 입력 화면
  if (!isStarted) {
    return (
      <div className="min-h-screen bg-gray-800 flex items-center justify-center p-4 font-sans">
        <div className="w-full max-w-lg mx-auto bg-gray-900/50 backdrop-blur-sm rounded-2xl shadow-2xl shadow-cyan-500/10 border border-gray-700 p-8 space-y-8 text-center">
          <header>
            <h1 className="text-4xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-500 mb-2">
              아밀라아제 최적 조건 탐색기
            </h1>
            <p className="text-gray-400 text-md">
              시작하기 전에 참여자 이름을 입력해주세요.
            </p>
          </header>
          <form onSubmit={handleStartGame}>
            <div className="space-y-4">
              <label htmlFor="participantName" className="sr-only">참여자 이름</label>
              <input
                id="participantName"
                type="text"
                value={participantName}
                onChange={(e) => setParticipantName(e.target.value)}
                placeholder="여기에 이름을 입력하세요"
                className="w-full px-4 py-3 bg-gray-800 border-2 border-gray-600 rounded-lg text-white text-lg placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 transition"
                required
                autoFocus
              />
              <button
                type="submit"
                disabled={!participantName.trim()}
                className="w-full px-8 py-4 bg-cyan-600 text-white font-bold text-xl rounded-lg hover:bg-cyan-500 focus:outline-none focus:ring-4 focus:ring-cyan-500 focus:ring-opacity-50 transition-all duration-300 disabled:bg-gray-600 disabled:cursor-not-allowed transform hover:scale-105"
              >
                실험 시작하기
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  // 메인 시뮬레이터 화면
  return (
    <div className="min-h-screen bg-gray-800 flex items-center justify-center p-4 font-sans">
      <div className="w-full max-w-4xl mx-auto bg-gray-900/50 backdrop-blur-sm rounded-2xl shadow-2xl shadow-cyan-500/10 border border-gray-700 p-8 space-y-8">
        
        <header className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-500">
              아밀라아제 최적 조건 탐색기
            </h1>
            <p className="text-gray-400 text-md">
              참여자: <span className="font-bold text-cyan-400">{participantName}</span>
            </p>
          </div>
          <button onClick={handleChangeParticipant} className="px-4 py-2 bg-gray-700 text-sm rounded-lg hover:bg-gray-600 transition">
            참여자 변경
          </button>
        </header>

        <div className="grid md:grid-cols-2 gap-8">
            <div className="space-y-6">
                <main className="space-y-6">
                <ControlSlider
                    label="산성도 (pH)"
                    unit=""
                    min={1}
                    max={14}
                    step={0.1}
                    value={ph}
                    onChange={(e) => setPh(parseFloat(e.target.value))}
                />
                <ControlSlider
                    label="온도 (°C)"
                    unit="°C"
                    min={10}
                    max={70}
                    step={1}
                    value={temperature}
                    onChange={(e) => setTemperature(parseInt(e.target.value, 10))}
                />
                </main>
                
                <div className="space-y-4">
                  <button
                      onClick={handleSimulation}
                      disabled={isSimulating}
                      className="w-full px-8 py-4 bg-cyan-600 text-white font-bold text-xl rounded-lg hover:bg-cyan-500 focus:outline-none focus:ring-4 focus:ring-cyan-500 focus:ring-opacity-50 transition-all duration-300 disabled:bg-gray-600 disabled:cursor-not-allowed transform hover:scale-105"
                  >
                      {isSimulating ? '실험 중...' : '🔬 실험 및 결과 확인'}
                  </button>
                  
                  {activity !== null && !isSimulating && (
                      <button
                      onClick={handleResetForNewAttempt}
                      className="w-full px-8 py-3 bg-gray-700 text-white font-bold text-lg rounded-lg hover:bg-gray-600 focus:outline-none focus:ring-4 focus:ring-gray-600 focus:ring-opacity-50 transition-all duration-300 transform hover:scale-105"
                      >
                      🔄 새로운 조건으로 다시 시도
                      </button>
                  )}
                </div>

                <section className="bg-gray-800 p-6 rounded-lg border border-gray-700 space-y-4">
                    <h2 className="text-xl font-semibold text-center text-gray-300">실험 결과</h2>
                    <div className="text-center">
                        <p className="text-lg text-gray-400">현재 효소 활성도</p>
                        <p className="text-6xl font-mono font-bold text-cyan-400 h-20 flex items-center justify-center">
                        {isSimulating ? '...' : (activity !== null ? `${activity}%` : '-')}
                        </p>
                    </div>
                    <ActivityBar activity={activity} />
                </section>
            </div>
            <section className="bg-gray-800 p-6 rounded-lg border border-gray-700 flex flex-col">
              <h2 className="text-2xl font-bold text-center text-gray-300 mb-4">🏆 명예의 전당</h2>
              {leaderboard.length === 0 ? (
                <div className="flex-grow flex items-center justify-center">
                  <p className="text-center text-gray-500">아직 기록이 없습니다. <br />첫 번째 기록을 남겨보세요!</p>
                </div>
              ) : (
                <div className="overflow-auto -mx-6 -my-6 px-6 py-6">
                  <table className="w-full text-left">
                    <thead className="text-xs text-cyan-400 uppercase bg-gray-700/50 sticky top-0">
                      <tr>
                        <th scope="col" className="px-4 py-3 text-center">순위</th>
                        <th scope="col" className="px-6 py-3">이름</th>
                        <th scope="col" className="px-6 py-3 text-center">최고 활성도</th>
                        <th scope="col" className="px-6 py-3 text-center">소요 시간</th>
                        <th scope="col" className="px-6 py-3 text-center">시도</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-700">
                      {leaderboard.map((entry, index) => (
                        <tr key={entry.name} className={`${entry.name === participantName ? 'bg-cyan-900/30' : ''}`}>
                          <td className="px-4 py-4 font-bold text-center text-xl">
                            {index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : index + 1}
                          </td>
                          <td className="px-6 py-4 font-medium text-white">{entry.name}</td>
                          <td className="px-6 py-4 text-center font-mono text-cyan-300 text-lg">{entry.score}%</td>
                          <td className="px-6 py-4 text-center font-mono text-gray-300">{entry.time}초</td>
                          <td className="px-6 py-4 text-center font-mono text-gray-300">{entry.attempts}회</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
               <div className="mt-auto pt-4 text-center">
                  <button onClick={handleResetLeaderboard} className="text-xs text-gray-500 hover:text-red-400 transition">
                    순위표 초기화
                  </button>
                </div>
            </section>
        </div>
      </div>
    </div>
  );
};

export default App;
