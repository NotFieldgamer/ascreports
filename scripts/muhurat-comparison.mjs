const displayedMinute = instant => Math.round(instant / 60000);

export function compareMuhuratWindows(expected, actual) {
  const group = rows => {
    const dates = new Map();
    for (const row of rows) {
      if (!dates.has(row.date)) dates.set(row.date,[]);
      dates.get(row.date).push(row);
    }
    for (const windows of dates.values()) windows.sort((a,b)=>a.from-b.from || a.until-b.until);
    return dates;
  };
  const reference = group(expected), calculated = group(actual);
  const dates = [...new Set([...reference.keys(),...calculated.keys()])].sort();
  const failures = [];
  let exactWindows = 0;
  for (const date of dates) {
    const wanted = reference.get(date) || [], found = calculated.get(date) || [];
    for (let index=0;index<Math.max(wanted.length,found.length);index++) {
      const expectedWindow = wanted[index], actualWindow = found[index];
      const fromMinutes = expectedWindow && actualWindow ? displayedMinute(actualWindow.from)-displayedMinute(expectedWindow.from) : null;
      const untilMinutes = expectedWindow && actualWindow ? displayedMinute(actualWindow.until)-displayedMinute(expectedWindow.until) : null;
      if (expectedWindow && actualWindow && fromMinutes === 0 && untilMinutes === 0) exactWindows++;
      else failures.push({date,window:index+1,expected:expectedWindow || null,actual:actualWindow || null,fromMinutes,untilMinutes});
    }
  }
  return {
    passed:failures.length === 0,
    expectedDates:reference.size,actualDates:calculated.size,
    expectedWindows:expected.length,actualWindows:actual.length,exactWindows,
    missingDates:[...reference.keys()].filter(date=>!calculated.has(date)),
    extraDates:[...calculated.keys()].filter(date=>!reference.has(date)),
    failures,
  };
}
