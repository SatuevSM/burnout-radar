// Тепловая шкала: спокойствие — холодные цвета, выгорание — горячие
const STOPS = [
  [0, [70, 92, 170]],    // индиго
  [25, [63, 143, 139]],  // бирюза
  [45, [233, 196, 106]], // янтарь
  [65, [244, 132, 95]],  // оранжевый
  [85, [230, 57, 70]],   // красный
  [100, [190, 30, 75]],  // малиновый
]

export function thermal(index, alpha = 1) {
  const v = Math.max(0, Math.min(100, Number(index) || 0))
  for (let i = 1; i < STOPS.length; i++) {
    const [p1, c1] = STOPS[i]
    const [p0, c0] = STOPS[i - 1]
    if (v <= p1) {
      const t = (v - p0) / (p1 - p0)
      const c = c0.map((x, k) => Math.round(x + (c1[k] - x) * t))
      return `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${alpha})`
    }
  }
  return `rgba(190, 30, 75, ${alpha})`
}

export const levelTo100 = (v) => ((v - 1) / 9) * 100

export function zone(index) {
  if (index == null) return { key: 'fog', label: 'Скрыто', hint: 'Меньше трёх ответов — данные защищены' }
  if (index < 35) return { key: 'calm', label: 'Спокойно', hint: 'Нагрузка в норме' }
  if (index < 60) return { key: 'warm', label: 'Напряжение', hint: 'Стоит присмотреться к нагрузке' }
  return { key: 'hot', label: 'Риск выгорания', hint: 'Пора снижать нагрузку и говорить с командой' }
}

export const FATIGUE_LABELS = [
  '', 'Полон сил', 'Бодро', 'Нормально', 'Чуть устал', 'Устал',
  'Заметно устал', 'Тяжело', 'Очень тяжело', 'На пределе', 'На нуле',
]
export const STRESS_LABELS = [
  '', 'Полный штиль', 'Спокойно', 'Ровно', 'Есть мелочи', 'Ощутимо',
  'Напряжённо', 'Давит', 'Сильно давит', 'Почти не справляюсь', 'Не справляюсь',
]

const MONTHS = ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек']
export function weekLabel(iso) {
  const d = new Date(iso + 'T00:00:00')
  const e = new Date(d); e.setDate(d.getDate() + 6)
  const a = `${d.getDate()} ${MONTHS[d.getMonth()]}`
  const b = `${e.getDate()} ${MONTHS[e.getMonth()]}`
  return `${a} – ${b}`
}
export function shortDate(iso) {
  const d = new Date(iso + 'T00:00:00')
  return `${d.getDate()}.${String(d.getMonth() + 1).padStart(2, '0')}`
}

export const fmt = (n) => (n == null ? '—' : Number(n).toLocaleString('ru-RU', { maximumFractionDigits: 1 }))

export function burnoutIndex(f, s, o) {
  return Math.round(((f - 1) / 9) * 40 + ((s - 1) / 9) * 40 + (Math.min(o, 20) / 20) * 20)
}

export function plural(n, [one, few, many]) {
  const m10 = n % 10, m100 = n % 100
  if (m10 === 1 && m100 !== 11) return one
  if (m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20)) return few
  return many
}

export const K_ANON = 3

export function humanError(e) {
  const m = (e && (e.message || e.error_description)) || String(e)
  if (/Invalid login credentials/i.test(m)) return 'Неверная почта или пароль'
  if (/already registered/i.test(m)) return 'Пользователь с такой почтой уже зарегистрирован'
  if (/Password should be at least/i.test(m)) return 'Пароль должен быть не короче 6 символов'
  if (/Email not confirmed/i.test(m)) return 'Почта не подтверждена — проверьте входящие'
  if (/rate limit/i.test(m)) return 'Слишком много попыток. Подождите минуту'
  if (/Failed to fetch/i.test(m)) return 'Нет связи с сервером. Проверьте интернет'
  return m
}
