
import { useState } from "react";
import * as XLSX from "xlsx";
import logoAyuntamiento from "./assets/logoayuntamiento.png";
import "./App.css";

const COLUMNAS = [
  "NO. PLAZA",
  "NOMBRE",
  "RFC",
  "CATEGORÍA",
  "SUELDO MENSUAL",
  "SALARIO DIARIO",
  "DÍAS TRAB.",
  "IMPORTE BRUTO",
  "I.S.S. Y S.",
  "PENSIÓN",
  "PRÉSTAMOS",
  "OTROS",
  "TOTAL A PAGAR",
  "FIRMA"
];

function App() {
  const [datos, setDatos] = useState([]);
  const [pagina, setPagina] = useState(0);
  const [archivo, setArchivo] = useState("");

  const PERSONAS_POR_PAGINA = 5;

  const cargarExcel = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();

    reader.onload = (event) => {
      const workbook = XLSX.read(
        new Uint8Array(event.target.result),
        { type: "array" }
      );

      const hoja = workbook.Sheets["BASE DATOS"];

      if (!hoja) {
        alert('No se encontró la hoja "BASE DATOS"');
        return;
      }

      const filas = XLSX.utils.sheet_to_json(hoja, {
        header: 1,
        defval: "",
        raw: false
      });

      // Extraer C:P desde la fila 8
      const registros = filas.slice(7)
        .map((fila, index) => ({
          id: index + 8,
          valores: Array.from(
            { length: 14 },
            (_, i) => fila[i + 2] ?? ""
          ),
          area: String(fila[1] ?? "").trim()
        }))
        // Mostrar únicamente registros que tengan área en columna B
        .filter(registro => registro.area !== "")
        // Evitar registros completamente vacíos
        .filter(registro =>
          registro.valores.some(v => String(v).trim() !== "")
        );

      setDatos(registros);
      setPagina(0);
      setArchivo(file.name);
    };

    reader.readAsArrayBuffer(file);
  };


  // Agrupar empleados por área y generar páginas independientes
  const paginas = Object.entries(
    datos.reduce((grupos, registro) => {
      const area = registro.area.trim();

      if (!grupos[area]) {
        grupos[area] = [];
      }

      grupos[area].push(registro);

      return grupos;
    }, {})
  ).flatMap(([area, empleados]) => {

    const totalPaginasArea = Math.ceil(
      empleados.length / PERSONAS_POR_PAGINA
    );

    return Array.from(
      { length: totalPaginasArea },
      (_, index) => ({
        area,
        personas: empleados.slice(
          index * PERSONAS_POR_PAGINA,
          (index + 1) * PERSONAS_POR_PAGINA
        ),
        numeroPagina: index + 1,
        totalPaginasArea
      })
    );
  });

  // Total de hojas de todas las áreas
  const totalPaginas = paginas.length;

  // Página que se está visualizando
  const paginaActual = paginas[pagina];

  const personas = paginaActual?.personas ?? [];


  const imprimir = () => {
    window.print();
  };

  return (
    <div className="aplicacion">

      <div className="controles">
        <h1>Autorización de Incentivo Anual</h1>

        <input
          type="file"
          accept=".xlsx,.xls"
          onChange={cargarExcel}
        />

        {archivo && <p>Archivo: {archivo}</p>}

        {datos.length > 0 && (
          <div className="acciones">
            <button
              disabled={pagina === 0}
              onClick={() => setPagina(p => p - 1)}
            >
              Anterior
            </button>

            <span>
              Área: {paginaActual?.area} |
              Página {paginaActual?.numeroPagina} de {paginaActual?.totalPaginasArea}
            </span>

            <button
              disabled={pagina + 1 >= totalPaginas}
              onClick={() => setPagina(p => p + 1)}
            >
              Siguiente
            </button>

            <button className="imprimir" onClick={imprimir}>
              Imprimir página
            </button>
          </div>
        )}
      </div>

      {datos.length > 0 && (
        <div className="hoja" id="documento">

          <header className="encabezado-documento">

            <div className="logo-ayuntamiento">
              <img
                src={logoAyuntamiento}
                alt="Logo del Ayuntamiento de Cintalapa"
              />
            </div>

            <div className="titulo-institucional">
              <h3>
                H. AYUNTAMIENTO DE CINTALAPA DE FIGUEROA, CHIAPAS
              </h3>

              <h3>
                AUTORIZACIÓN DE INCENTIVO ANUAL 2026
              </h3>
            </div>

            <div className="informacion">
              <p>
                <b>FUENTE DE FINANCIAMIENTO:</b>
                {" "}FONDO GENERAL DE PARTICIPACIONES 2026.
              </p>

              <p>
                <b>ÁREA:</b>
                {" "}{paginaActual.area.toUpperCase()}.
              </p>

              <p>
                <b>PERIODO:</b>
                {" "}DEL 1 DE ENERO AL 31 DE DICIEMBRE DE 2026.
              </p>
            </div>

            <div className="numero-pagina">
              Página {paginaActual.numeroPagina} de {paginaActual.totalPaginasArea}
            </div>

          </header>

          <table className="tabla-nomina">

            <thead>
              <tr>
                {COLUMNAS.map((columna, i) => (
                  <th key={i}>{columna}</th>
                ))}
              </tr>
            </thead>

            <tbody>
              {personas.map((persona) => (
                <tr key={persona.id}>
                  {persona.valores.map((valor, i) => (
                    <td key={i}>
                      {i === 13 ? (
                        <div className="espacio-firma">
                          <div className="linea-firma"></div>
                          <span>{valor}</span>
                        </div>
                      ) : (
                        valor
                      )}
                    </td>
                  ))}
                </tr>
              ))}

              {Array.from({
                length: PERSONAS_POR_PAGINA - personas.length
              }).map((_, i) => (
                <tr className="fila-vacia" key={`vacia-${i}`}>
                  {COLUMNAS.map((_, j) => (
                    <td key={j}></td>
                  ))}
                </tr>
              ))}
            </tbody>

          </table>

          <footer className="firmas">

            <div>
              <strong>ELABORÓ:</strong>

              <p>LIC. CAROL NANDAYA PA SIU.</p>
              <p>DIRECTORA DE RECURSOS HUMANOS.</p>
            </div>

            <div>
              <strong>PAGÓ:</strong>

              <p>ING. LINO YONI GARCÍA.</p>
              <p>TESORERO MUNICIPAL.</p>
            </div>

            <div>
              <strong>AUTORIZÓ:</strong>

              <p>PROF. EVA ELIA GUZMÁN GUTIÉRREZ.</p>
              <p>PRESIDENTA MUNICIPAL.</p>
            </div>

          </footer>

        </div>
      )}

      {!datos.length && (
        <div className="mensaje">
          <h2>Cargar archivo Excel</h2>
          <p>
            Selecciona tu archivo para generar las hojas
            de autorización con cinco personas por página.
          </p>
        </div>
      )}

    </div>
  );
}

export default App;
