(async () => {
  const [diagnosis, treatment, adults, stimulants, stateAdhd, states] = await Promise.all([
    d3.csv("data/adhd_children_diagnosis.csv", d3.autoType),
    d3.csv("data/adhd_children_treatment.csv", d3.autoType),
    d3.csv("data/adhd_adults_2025.csv", d3.autoType),
    d3.csv("data/stimulants_by_state.csv", d3.autoType),
    d3.csv("data/state_adhd_children_2016_2019.csv", d3.autoType),
    d3.json("data/states.json")
  ]);
  document.getElementById("loading").remove();
  document.getElementById("fig-diagnosis").append(diagnosisScrolly(diagnosis, adults, treatment, palette));
  document.getElementById("fig-treatment").append(treatmentScrolly(treatment, adults, palette));
  document.getElementById("fig-supply").append(supplyFigure(stimulants, palette));
  document.getElementById("fig-explorer").append(stateExplorer(stimulants, states, stateAdhd, palette));
})();
