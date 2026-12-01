import { useState, type ChangeEvent } from "react";
import { Chart as ChartJS, registerables, type ChartData } from "chart.js";
import { Chart } from "react-chartjs-2";

// load example data, this is data for how many people ordered subscriptions over time (tarify)
import exampleCsv from "./mobile-subscriptions.csv?raw";

// create a chart and add the basic functions a graph needs
ChartJS.register(...registerables);

const digits = [1, 2, 3, 4, 5, 6, 7, 8, 9];

// benford law formula
const benford = digits.map((d) => Math.log10(1 + 1 / d) * 100);

// splits into columns
function splitLine(line: string) {
  let separator = ",";
  if (line.includes(";")) separator = ";";
  if (line.includes("\t")) separator = "\t";

  return line.split(separator);
}

// counts the occurences of every digit as a first digit
function countDigits(lines: string[], column: number) {

  // 1 zero per digit, 1-9
  const counts = [0, 0, 0, 0, 0, 0, 0, 0, 0];

  for (const line of lines) {
    let cells = splitLine(line);
    if (column >= 0) cells = [cells[column] || ""];

    for (const cell of cells) {
      // trim space, quotes, czk
      const value = cell.replace(/"|\s|CZK|Kč/g, "");

      // filter out every non-number
      const isNumber = /^-?\d+([.,]\d+)?$/.test(value);
      if (!isNumber) continue;

      // find the first digit that is not zero
      const match = value.match(/[1-9]/);
      if (match) {
        // adds a number to a digit -1
        counts[Number(match[0]) - 1]++;
      }
    }
  } 

  return counts;
}

// one decimal place and a comma instead of a dot because it is czech
function format(number: number) {
  return number.toFixed(1).replace(".", ",");
}

function App() {
  // on text or col change chart is drawn again
  const [text, setText] = useState("");
  const [column, setColumn] = useState(-1);

  const lines = text.split("\n");
  const headers = splitLine(lines[0]);
  const counts = countDigits(lines, column);

  // count numbers and from that percents
  const total = counts.reduce((sum, count) => sum + count, 0);
  const percents = counts.map((count) =>
    total > 0 ? (count / total) * 100 : 0,
  );

  // chooses the third column for the benford - works just for the sample data
  function loadExample() {
    setText(exampleCsv);
    setColumn(2);
  }

  // on new text change to all columns
  function changeText(newText: string) {
    setText(newText);
    setColumn(-1);
  }

  // puts the uploaded file in the text box
  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (file) {
      changeText(await file.text());
    }
  }

  // what the chart displays as data
  const chartData: ChartData<"bar" | "line"> = {
    labels: digits,
    datasets: [
      {
        type: "line",
        label: "Benfordův zákon",
        data: benford,
        borderColor: "gold",
        backgroundColor: "gold",
      },
      {
        type: "bar",
        label: "Vaše data",
        data: percents,
        backgroundColor: "green",
      },
    ],
  };

  // x and y line names for chart
  const chartOptions = {
    locale: "cs-CZ",
    scales: {
      x: { title: { display: true, text: "První číslice" } },
      y: { beginAtZero: true, title: { display: true, text: "Četnost (%)" } },
    },
  };

  return (
    <div>
      <h1>Benfordův zákon</h1>
      <p>
        Na této stránce můžete vidět Benfordův zákon v praxi. Co vlastně dělá?
        Říká nám že čím je číslice menší, tím častěji se objevuje na prvním
        místě čísla.
      </p>

      <p>
        Toto pravidlo platí v obvyklých souborech s čísly jako počet obyvatel,
        účetní výkazy a podobně. Hlavním použitím Benfordova zákona je například
        kontrola účetních záznamů nebo kontrola nesrovnalostí volebních
        výsledků.
      </p>

      <h2>Vstupní data</h2>
      <button onClick={loadExample}>
        Načíst sample data (předplatné mobilních tarifů ve světě)
      </button>

      <p>Nahrajte soubor CSV:</p>
      <input type="file" accept=".csv,.txt" onChange={handleFile} />

      <p>Nebo vložte CSV do pole:</p>
      <textarea
        rows={7}
        value={text}
        onChange={(event) => changeText(event.target.value)}
      />

      <p>
        {" "}
        {/* menu for choosing which column gets analyzed  */}
        Analyzovaný sloupec:{" "}
        <select
          value={column}
          onChange={(event) => setColumn(Number(event.target.value))}
        >
          <option value={-1}>Všechny sloupce</option>
          {headers.map((name, i) => (
            <option key={i} value={i}>
              {name.replace(/"/g, "") || "Sloupec " + (i + 1)}
            </option>
          ))}
        </select>
      </p>

      <h2>Graf četnosti prvních číslic</h2>
      <p>Počet nalezených čísel: {total}</p>
      <Chart type="bar" data={chartData} options={chartOptions} />

      <h2>Porovnání s Benfordovým zákonem</h2>
      <table>
        <thead>
          <tr>
            <th>Číslice</th>
            <th>Počet</th>
            <th>Vaše data</th>
            <th>Benford</th>
            <th>Rozdíl</th>
          </tr>
        </thead>
        <tbody>
          {digits.map((d, i) => (
            <tr key={d}>
              <td>{d}</td>
              <td>{counts[i]}</td>
              <td>{format(percents[i])} %</td>
              <td>{format(benford[i])} %</td>
              {/* difference from benford law */}
              <td>
                {total > 0 ? format(percents[i] - benford[i]) + " p. b." : "-"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default App;
