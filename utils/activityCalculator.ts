
// utils/activityCalculator.ts

/**
 * 가우시안 함수(정규 분포 곡선)를 사용하여 특정 값에 대한 활성도를 계산합니다.
 * 이 모델은 최적의 조건에서 활성도가 100이 되고, 멀어질수록 부드럽게 감소하는 곡선을 만듭니다.
 * @param value 현재 값 (예: pH 또는 온도)
 * @param optimal 최적 값 (활성도가 100이 되는 지점)
 * @param stdDev 표준 편차 (곡선의 뾰족함 또는 완만함을 결정)
 * @returns 0에서 100 사이의 활성도 값
 */
const calculateGaussianActivity = (value: number, optimal: number, stdDev: number): number => {
  const exponent = -Math.pow(value - optimal, 2) / (2 * Math.pow(stdDev, 2));
  return 100 * Math.exp(exponent);
};

/**
 * 주어진 pH와 온도를 바탕으로 아밀라아제의 최종 활성도를 계산합니다.
 * @param ph 산성도 값 (1-14)
 * @param temperature 온도 값 (°C)
 * @returns 최종 효소 활성도 (0-100, 정수로 반올림)
 */
export const calculateAmylaseActivity = (ph: number, temperature: number): number => {
  // pH에 대한 최적 조건: pH 7 (중성), 표준편차 2
  // pH 7에서 가장 활발하며, 7에서 멀어질수록 활성도가 점차 감소합니다.
  const phActivity = calculateGaussianActivity(ph, 7, 2);

  // 온도에 대한 최적 조건: 37°C (체온), 표준편차 10
  // 37°C에서 가장 활발하며, 이보다 너무 높거나 낮으면 활성도가 감소합니다.
  const tempActivity = calculateGaussianActivity(temperature, 37, 10);

  // 두 활성도를 결합하여 최종 활성도를 계산합니다.
  // 한 조건이라도 최적이 아니면 전체 활성도가 감소하도록, 두 활성도의 비율을 곱합니다.
  const finalActivity = (phActivity / 100) * tempActivity;

  return Math.round(finalActivity);
};
