function drugSeries(stimulants, state, palette, unit) {
  const rows = state ? stimulants.filter(d => d.state === state) : stimulants;
  return palette.drugs.map(drug => {
    const byYear = d3.rollup(rows.filter(d => d.drug === drug), v => ({
      grams: d3.sum(v, d => d.grams),
      population: d3.sum(v, d => d.population)
    }), d => d.year);
    return {
      drug,
      values: d3.range(2006, 2026).map(year => {
        const t = byYear.get(year);
        return {year, rate: t && t.grams > 0 ? palette.convert(t.grams / t.population * 1e5, drug, unit) : NaN};
      })
    };
  });
}
