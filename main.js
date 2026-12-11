(async () => {
  const [diagnosis, treatment, adults, stimulants, stateAdhd, states, fills] = await Promise.all([
    d3.csv("adhd_children_diagnosis.csv", d3.autoType),
    d3.csv("adhd_children_treatment.csv", d3.autoType),
    d3.csv("adhd_adults_2025.csv", d3.autoType),
    d3.csv("stimulants_by_state.csv", d3.autoType),
    d3.csv("state_adhd_children_2016_2019.csv", d3.autoType),
    d3.json("states.json"),
    d3.csv("stimulant_fills_by_age_sex_2016_2021.csv", d3.autoType)
  ]);
  document.getElementById("loading").remove();
  document.getElementById("fig-diagnosis").append(diagnosisScrolly(diagnosis, adults, treatment, palette));
  document.getElementById("fig-treatment").append(treatmentScrolly(treatment, adults, palette));
  document.getElementById("fig-supply").append(supplyFigure(stimulants, fills, palette));
  document.getElementById("fig-explorer").append(stateExplorer(stimulants, states, stateAdhd, palette));
})();
