import { useState, useCallback } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { useNavigate } from "react-router-dom";
import { db } from "../db";
import { CURRENCIES, getCurrencySymbol, getCurrencyName, getRate, convertCurrency } from "../currency";
import Calculator from "../components/Calculator";

const POCKETS = [
  { key: "cash" as const, label: "현금", icon: "💵" },
  { key: "qr" as const, label: "QR", icon: "📱" },
  { key: "card" as const, label: "카드", icon: "💳" },
];

const CATEGORIES = [
  { key: "food", label: "식비", icon: "🍽" },
  { key: "transport", label: "교통", icon: "🚕" },
  { key: "lodging", label: "숙소", icon: "🏨" },
  { key: "shopping", label: "쇼핑", icon: "🛍" },
  { key: "tourism", label: "관광", icon: "🎫" },
  { key: "etc", label: "기타", icon: "📦" },
];

export default function ExpenseInput() {
  const navigate = useNavigate();

  const budget = useLiveQuery(
    async () => (await db.budgets.orderBy('createdAt').reverse().first()) ?? null,
  );
  const baseCurrency = budget?.currency ?? 'KRW';

  const [expenseCurrency, setExpenseCurrency] = useState<string | null>(null);
  // 실제 사용할 통화: 선택 안 했으면 예산 통화
  const activeCurrency = expenseCurrency ?? baseCurrency;

  const [selectedPocket, setSelectedPocket] = useState<
    "cash" | "qr" | "card"
  >("cash");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [memo, setMemo] = useState("");

  const [gpsEnabled, setGpsEnabled] = useState(false);
  const [location, setLocation] = useState<{
    lat: number;
    lng: number;
    address?: string;
  } | null>(null);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsError, setGpsError] = useState(false);

  const [gpsErrorMsg, setGpsErrorMsg] = useState('');

  const fetchLocation = useCallback((highAccuracy: boolean) => {
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        setLocation({ lat: latitude, lng: longitude });
        setGpsLoading(false);

        // 역지오코딩으로 대략 주소 가져오기
        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json&accept-language=ko&zoom=16`,
          );
          if (res.ok) {
            const data = await res.json();
            const addr = data.address;
            const short =
              addr?.road || addr?.neighbourhood || addr?.suburb || addr?.town || '';
            const city = addr?.city || addr?.state || '';
            const label = [short, city].filter(Boolean).join(', ');
            if (label) {
              setLocation((prev) => prev ? { ...prev, address: label } : prev);
            }
          }
        } catch {
          // 역지오코딩 실패해도 좌표는 이미 저장됨
        }
      },
      (err) => {
        // highAccuracy 실패 시 낮은 정확도로 재시도
        if (highAccuracy && err.code !== err.PERMISSION_DENIED) {
          fetchLocation(false);
          return;
        }
        setGpsError(true);
        setGpsLoading(false);
        if (err.code === err.PERMISSION_DENIED) {
          setGpsErrorMsg('위치 권한이 거부되었습니다');
        } else if (err.code === err.TIMEOUT) {
          setGpsErrorMsg('위치 요청 시간 초과');
        } else {
          setGpsErrorMsg('위치를 가져올 수 없습니다');
        }
      },
      {
        enableHighAccuracy: highAccuracy,
        timeout: highAccuracy ? 8000 : 15000,
        maximumAge: 60000,
      },
    );
  }, []);

  const handleGpsToggle = useCallback(() => {
    if (gpsEnabled) {
      setGpsEnabled(false);
      setLocation(null);
      setGpsError(false);
      setGpsErrorMsg('');
      return;
    }

    if (!navigator.geolocation) {
      setGpsError(true);
      setGpsErrorMsg('이 기기에서 GPS를 지원하지 않습니다');
      return;
    }

    setGpsEnabled(true);
    setGpsLoading(true);
    setGpsError(false);
    setGpsErrorMsg('');
    fetchLocation(true);
  }, [gpsEnabled, fetchLocation]);

  const handleSave = useCallback(
    async (amount: number) => {
      if (amount <= 0) return;

      const converted = convertCurrency(amount, activeCurrency, baseCurrency, budget?.customRates);

      await db.expenses.add({
        id: crypto.randomUUID(),
        amount,
        currency: activeCurrency,
        convertedAmount: activeCurrency !== baseCurrency ? converted : undefined,
        pocket: selectedPocket,
        memo: memo || undefined,
        location: location
          ? { latitude: location.lat, longitude: location.lng, address: location.address }
          : undefined,
        category: selectedCategory || undefined,
        createdAt: new Date(),
      });

      navigate("/");
    },
    [selectedPocket, memo, location, selectedCategory, navigate, activeCurrency, baseCurrency]
  );

  return (
    <div className="flex flex-col h-full px-4 pt-3 pb-2">
      {/* 상단 컨트롤 영역 (스크롤 가능) */}
      <div className="flex-shrink-0 overflow-y-auto space-y-3" style={{ maxHeight: '40vh' }}>
        {/* 1. 주머니 선택 */}
        <div className="flex rounded-xl bg-gray-100 p-1">
          {POCKETS.map((p) => (
            <button
              key={p.key}
              onClick={() => setSelectedPocket(p.key)}
              className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all ${
                selectedPocket === p.key
                  ? "bg-white shadow text-gray-900"
                  : "text-gray-500"
              }`}
            >
              {p.icon} {p.label}
            </button>
          ))}
        </div>

        {/* 2. 지출 통화 선택 */}
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-500 shrink-0">통화</span>
          <div className="flex gap-1.5 flex-1 overflow-x-auto">
            {CURRENCIES.map((c) => (
              <button
                key={c.code}
                onClick={() => setExpenseCurrency(c.code === baseCurrency && expenseCurrency === null ? null : c.code === baseCurrency ? null : c.code)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all ${
                  activeCurrency === c.code
                    ? "bg-blue-500 text-white"
                    : "bg-gray-100 text-gray-500"
                }`}
              >
                {c.symbol} {c.code}
              </button>
            ))}
          </div>
        </div>

        {/* 통화 다를 때 환율 안내 */}
        {activeCurrency !== baseCurrency && (
          <div className="text-xs bg-amber-50 rounded-lg px-3 py-2 space-y-0.5">
            <p className="text-amber-700 font-medium">
              1 {getCurrencyName(activeCurrency)}({getCurrencySymbol(activeCurrency)}) = {getCurrencySymbol(baseCurrency)}{getRate(activeCurrency, baseCurrency, budget?.customRates).toLocaleString('ko-KR', { maximumFractionDigits: 2 })}
            </p>
            <p className="text-amber-500">
              설정에서 환율 수정 가능
            </p>
          </div>
        )}

        {/* 3. 카테고리 선택 */}
        <div className="grid grid-cols-3 gap-2">
          {CATEGORIES.map((c) => (
            <button
              key={c.key}
              onClick={() =>
                setSelectedCategory(selectedCategory === c.key ? null : c.key)
              }
              className={`flex flex-col items-center py-2 rounded-xl text-sm transition-all ${
                selectedCategory === c.key
                  ? "bg-blue-50 ring-2 ring-blue-400 text-blue-700 font-semibold"
                  : "bg-gray-50 text-gray-600"
              }`}
            >
              <span className="text-xl">{c.icon}</span>
              <span className="text-xs mt-0.5">{c.label}</span>
            </button>
          ))}
        </div>

        {/* 3. 메모 + GPS (한 줄) */}
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={memo}
            onChange={(e) => setMemo(e.target.value)}
            placeholder="메모 (선택)"
            className="flex-1 min-w-0 rounded-xl bg-gray-50 px-3 py-2 text-sm text-gray-900 placeholder-gray-400 outline-none focus:ring-2 focus:ring-blue-300"
          />
          <button
            onClick={handleGpsToggle}
            className={`shrink-0 flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm transition-colors ${
              gpsError
                ? "bg-red-50 text-red-500"
                : gpsEnabled
                  ? "bg-blue-50 text-blue-600"
                  : "bg-gray-50 text-gray-400"
            }`}
          >
            <span>📍</span>
            {gpsLoading ? (
              <span className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-blue-400 border-t-transparent" />
            ) : location ? (
              <span className="text-xs text-green-600 font-medium max-w-24 truncate">
                {location.address || '✓'}
              </span>
            ) : gpsError ? (
              <span className="text-xs text-red-500 max-w-28 truncate">{gpsErrorMsg || '실패'}</span>
            ) : null}
          </button>
        </div>
      </div>

      {/* 5. 계산기 (하단 ~60%) */}
      <div className="flex-1 mt-3 min-h-0 flex flex-col justify-end">
        <Calculator onConfirm={handleSave} />
      </div>
    </div>
  );
}
