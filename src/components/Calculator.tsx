import { useState, useCallback } from "react";

export interface CalculatorProps {
  onConfirm: (amount: number) => void;
  initialValue?: number;
}

type Operator = "+" | "-" | null;

const formatNumber = (n: number): string =>
  new Intl.NumberFormat("ko-KR").format(n);

const vibrate = () => {
  if (navigator.vibrate) navigator.vibrate(10);
};

const MAX_DIGITS = 10;

export default function Calculator({
  onConfirm,
  initialValue = 0,
}: CalculatorProps) {
  const [current, setCurrent] = useState<string>(
    initialValue > 0 ? String(initialValue) : "0"
  );
  const [previous, setPrevious] = useState<number | null>(null);
  const [operator, setOperator] = useState<Operator>(null);

  const currentNumber = Number(current);

  const compute = useCallback(
    (prev: number, op: Operator, cur: number): number => {
      if (op === "+") return prev + cur;
      if (op === "-") return prev - cur;
      return cur;
    },
    []
  );

  const handleDigit = useCallback(
    (digit: string) => {
      vibrate();
      setCurrent((prev) => {
        if (prev === "0") return digit === "0" ? "0" : digit;
        const next = prev + digit;
        if (next.replace(/^-/, "").length > MAX_DIGITS) return prev;
        return next;
      });
    },
    []
  );

  const handleMultiZero = useCallback(
    (zeros: string) => {
      vibrate();
      setCurrent((prev) => {
        if (prev === "0") return "0";
        const next = prev + zeros;
        if (next.replace(/^-/, "").length > MAX_DIGITS) return prev;
        return next;
      });
    },
    []
  );

  const handleOperator = useCallback(
    (op: Operator) => {
      vibrate();
      if (previous !== null && operator) {
        const result = compute(previous, operator, currentNumber);
        setPrevious(result);
        setCurrent("0");
        setOperator(op);
      } else {
        setPrevious(currentNumber);
        setCurrent("0");
        setOperator(op);
      }
    },
    [previous, operator, currentNumber, compute]
  );

  const handleBackspace = useCallback(() => {
    vibrate();
    setCurrent((prev) => (prev.length <= 1 ? "0" : prev.slice(0, -1)));
  }, []);

  const handleClear = useCallback(() => {
    vibrate();
    setCurrent("0");
    setPrevious(null);
    setOperator(null);
  }, []);

  const handleConfirm = useCallback(() => {
    vibrate();
    let result = currentNumber;
    if (previous !== null && operator) {
      result = compute(previous, operator, currentNumber);
    }
    onConfirm(result);
  }, [previous, operator, currentNumber, compute, onConfirm]);

  const btnBase =
    "flex items-center justify-center h-14 rounded-xl text-lg font-semibold select-none transition-all duration-100 active:scale-95 touch-action-manipulation";
  const btnDigit = `${btnBase} bg-gray-100 text-gray-900 active:bg-gray-300`;
  const btnOp = `${btnBase} bg-amber-100 text-amber-800 active:bg-amber-300`;
  const btnDanger = `${btnBase} bg-red-100 text-red-700 active:bg-red-300`;
  const btnConfirm = `${btnBase} bg-blue-500 text-white text-xl active:bg-blue-700 col-span-4`;

  return (
    <div className="w-full" style={{ touchAction: "manipulation" }}>
      {/* Display */}
      <div className="mb-4 rounded-xl bg-gray-50 px-4 py-3 text-right">
        {previous !== null && operator && (
          <div className="text-sm text-gray-400">
            {formatNumber(previous)} {operator}
          </div>
        )}
        <div className="text-3xl font-bold text-gray-900 tabular-nums">
          {formatNumber(currentNumber)}
        </div>
      </div>

      {/* Keypad */}
      <div className="grid grid-cols-4 gap-2">
        {/* Row 1 */}
        <button className={btnDigit} onClick={() => handleDigit("7")}>7</button>
        <button className={btnDigit} onClick={() => handleDigit("8")}>8</button>
        <button className={btnDigit} onClick={() => handleDigit("9")}>9</button>
        <button className={btnDanger} onClick={handleBackspace}>⌫</button>

        {/* Row 2 */}
        <button className={btnDigit} onClick={() => handleDigit("4")}>4</button>
        <button className={btnDigit} onClick={() => handleDigit("5")}>5</button>
        <button className={btnDigit} onClick={() => handleDigit("6")}>6</button>
        <button className={btnDanger} onClick={handleClear}>C</button>

        {/* Row 3 */}
        <button className={btnDigit} onClick={() => handleDigit("1")}>1</button>
        <button className={btnDigit} onClick={() => handleDigit("2")}>2</button>
        <button className={btnDigit} onClick={() => handleDigit("3")}>3</button>
        <button className={btnOp} onClick={() => handleOperator("-")}>−</button>

        {/* Row 4 */}
        <button className={btnDigit} onClick={() => handleDigit("0")}>0</button>
        <button className={btnDigit} onClick={() => handleMultiZero("00")}>00</button>
        <button className={btnDigit} onClick={() => handleMultiZero("000")}>000</button>
        <button className={btnOp} onClick={() => handleOperator("+")}>+</button>

        {/* Confirm */}
        <button className={btnConfirm} onClick={handleConfirm}>확인</button>
      </div>
    </div>
  );
}
