import { Theme } from '@mui/material';

// Utility for student-specific bell curve calculations
export const calculateStudentBellCurveData = (
  scores: number[],
  theme: Theme,
  userScore: number | null
) => {
  const xMin = 50;
  const xMax = 100;

  const mean =
    scores.reduce((sum, val) => sum + val, 0) / scores.length || xMin;

  const stdDev =
    Math.sqrt(scores.reduce((sum, val) => sum + (val - mean) ** 2, 0) / scores.length) || 1;

  const x = Array.from(
    { length: 200 },
    (_, i) => xMin + ((xMax - xMin) * i) / 199
  );

  const gaussian = (x: number) =>
    (1 / (stdDev * Math.sqrt(2 * Math.PI))) *
    Math.exp(-0.5 * ((x - mean) / stdDev) ** 2);

  // Convert density to frequency by scaling y by the sample size
  const y = x.map((xi) => gaussian(xi) * scores.length);

  const data: any[] = [
    {
      x,
      y,
      type: 'scatter',
      mode: 'lines',
      line: { color: theme.palette.primary.main },
    },
  ];

  let annotations: any[] = [];
  if (userScore !== null) {
    const shadedX = x.filter((xi) => xi <= userScore);
    const userGaussianValue = gaussian(userScore) * scores.length;
    const shadedY = shadedX.map((xi) => gaussian(xi) * scores.length);

    data.push(
      {
        x: [...shadedX, userScore],
        y: [...shadedY, userGaussianValue, 0],
        type: 'scatter',
        mode: 'lines',
        showlegend: false,
      },
      {
        x: [userScore, userScore],
        y: [0, Math.max(...y) * 1.1],
        type: 'scatter',
        mode: 'lines',
        line: { color: theme.palette.secondary.main, dash: 'dot' },
        showlegend: false,
      }
    );

    annotations = [
      {
        x: userScore,
        y: Math.max(...y) * 1.15,
        xref: 'x',
        yref: 'y',
        text: `Your Score: ${userScore}`,
        showarrow: true,
        arrowhead: 2,
        ax: 0,
        ay: -40,
        font: {
          color: theme.palette.text.primary,
          size: 12,
        },
        arrowcolor: theme.palette.secondary.main,
      },
    ];
  }

  return {
    data,
    layout: {
      xaxis: {
        range: [xMin, xMax],
        showgrid: true,
        zeroline: false,
        tickfont: { color: theme.palette.text.primary },
      },
      yaxis: {
        showgrid: true,
        zeroline: false,
        tickfont: { color: theme.palette.text.primary },
      },
      annotations,
      showlegend: false,
      plot_bgcolor: theme.palette.background.paper,
      paper_bgcolor: theme.palette.background.default,
    },
    stats: {
      mean,
      topScore: Math.max(...scores),
    },
  };
};


export const calculateInstructorBellCurveData = (
    scores: number[],
    theme: Theme
  ) => {
    const xMin = 50;
    const xMax = 100;

    const mean =
      scores.reduce((sum, val) => sum + val, 0) / scores.length || xMin;

    const stdDev =
      Math.sqrt(scores.reduce((sum, val) => sum + (val - mean) ** 2, 0) / scores.length) || 1;

    const x = Array.from(
      { length: 200 },
      (_, i) => xMin + ((xMax - xMin) * i) / 199
    );

    const gaussian = (x: number) =>
      (1 / (stdDev * Math.sqrt(2 * Math.PI))) *
      Math.exp(-0.5 * ((x - mean) / stdDev) ** 2);

    // Convert density to frequency by scaling y by the sample size
    const y = x.map((xi) => gaussian(xi) * scores.length);

    const ciLower = mean - 1.96 * stdDev;
    const ciUpper = mean + 1.96 * stdDev;

    const data: any[] = [
      {
        x,
        y,
        type: 'scatter',
        mode: 'lines',
        line: { color: theme.palette.primary.main },
      },
      {
        x: [mean, mean],
        y: [0, Math.max(...y) * 1.1],
        type: 'scatter',
        mode: 'lines',
        line: { color: theme.palette.secondary.main, dash: 'dot' },
        showlegend: false,
      },
    ];

    return {
      data,
      layout: {
        xaxis: {
          range: [xMin, xMax],
          showgrid: true,
          zeroline: false,
          tickfont: { color: theme.palette.text.primary },
        },
        yaxis: {
          showgrid: true,
          zeroline: false,
          tickfont: { color: theme.palette.text.primary },
        },
        showlegend: false,
        plot_bgcolor: theme.palette.background.paper,
        paper_bgcolor: theme.palette.background.default,
      },
      stats: {
        mean,
        stdDev,
        ciLower,
        ciUpper, // Retained in stats but not used in the graph
      },
    };
  };
