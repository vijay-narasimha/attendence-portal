import { useState } from 'react';

export default function AttendanceCalendar({
  attendance = [],
  corrections = [],
  onDateClick
}) {
  const [currentDate, setCurrentDate] = useState(new Date());

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const monthName = currentDate.toLocaleString('default', {
    month: 'long',
    year: 'numeric'
  });

  const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  const getDateKey = (date) => {
    if (!date) return '';
    if (typeof date === 'string') return date.substring(0, 10);

    const d = new Date(date);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };

const getDayStatus = (day) => {
  const dateKey = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

  const record = attendance.find(
    (r) => getDateKey(r.work_date) === dateKey
  );

  if (record?.status?.toLowerCase() === 'present') return 'present';
  if (record?.status?.toLowerCase() === 'absent') return 'absent';

  return '';
};

  const today = new Date();

  const isToday = (day) =>
    day === today.getDate() &&
    month === today.getMonth() &&
    year === today.getFullYear();

  const goToPreviousMonth = () =>
    setCurrentDate(new Date(year, month - 1, 1));

  const goToNextMonth = () =>
    setCurrentDate(new Date(year, month + 1, 1));

  const styles = {
    container: {
      background: '#ffffff',
      border: '1px solid #e5eaf2',
      borderRadius: '18px',
      padding: '16px',
      boxShadow: '0 4px 18px rgba(15,23,42,0.04)',
      width: '100%',
      boxSizing: 'border-box'
    },
    header: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: '24px'
    },
    navButton: {
      border: '1px solid #e2e8f0',
      background: '#ffffff',
      borderRadius: '10px',
      width: '40px',
      height: '40px',
      cursor: 'pointer',
      fontSize: '18px',
      color: '#334155'
    },
    monthTitle: {
      fontSize: '20px',
      fontWeight: '700',
      color: '#1e293b',
      margin: 0
    },
    legend: {
      display: 'flex',
      gap: '20px',
      flexWrap: 'wrap',
      marginBottom: '20px',
      fontSize: '13px',
      color: '#64748b'
    },
    legendItem: {
      display: 'flex',
      alignItems: 'center',
      gap: '8px'
    },
    dot: {
      width: '10px',
      height: '10px',
      borderRadius: '50%'
    },
    grid: {
      display: 'grid',
      gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
      gap: '5px'
    },
    weekday: {
      textAlign: 'center',
      padding: '10px 4px',
      fontSize: '12px',
      fontWeight: '600',
      color: '#64748b'
    },
    day: {
      minHeight: '45px',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: '12px',
      border: '1px solid #edf1f7',
      cursor: 'pointer',
      fontSize: '14px',
      transition: '0.2s',
      gap: '8px'
    }
  };

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <button style={styles.navButton} onClick={goToPreviousMonth}>
          ←
        </button>

        <h2 style={styles.monthTitle}>{monthName}</h2>

        <button style={styles.navButton} onClick={goToNextMonth}>
          →
        </button>
      </div>

      <div style={styles.legend}>
        <div style={styles.legendItem}>
          <span style={{ ...styles.dot, background: '#22c55e' }} />
          Present
        </div>

        <div style={styles.legendItem}>
          <span style={{ ...styles.dot, background: '#ef4444' }} />
          Absent
        </div>
      </div>

      <div style={styles.grid}>
        {weekdays.map((weekday) => (
          <div key={weekday} style={styles.weekday}>
            {weekday}
          </div>
        ))}

        {Array.from({ length: firstDay }).map((_, i) => (
          <div key={`empty-${i}`} />
        ))}

        {Array.from({ length: daysInMonth }, (_, i) => {
          const day = i + 1;
          const status = getDayStatus(day);

          const background =
            status === 'present'
              ? '#dcfce7'
              : status === 'absent'
              ? '#fee2e2'
              : '#ffffff';

          const color =
            status === 'present'
              ? '#166534'
              : status === 'absent'
              ? '#991b1b'
              : '#334155';

          return (
            <button
  key={day}
  disabled={status !== 'absent'}
  onClick={() =>
    status === 'absent' &&
    onDateClick?.(
      `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
    )
  }
              style={{
                ...styles.day,
                background,
                color,
                border: isToday(day)
                  ? '2px solid #3b82f6'
                  : '1px solid #edf1f7',
                fontWeight: isToday(day) ? '700' : '500'
              }}
            >
              <span>{day}</span>

              {status && (
                <span
                  style={{
                    ...styles.dot,
                    background:
                      status === 'present' ? '#22c55e' : '#ef4444'
                  }}
                />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}