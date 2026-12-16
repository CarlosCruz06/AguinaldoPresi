
import { useState } from "react";
import * as XLSX from "xlsx";
import logoAyuntamiento from "./assets/logoayuntamiento.png";
import "./App.css";

// ==========================================
// COLUMNAS DEL DOCUMENTO
// ==========================================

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

// ==========================================
// DICCIONARIO DE FUENTES DE FINANCIAMIENTO
// ==========================================

const FUENTES_FINANCIAMIENTO = {
  "F.A.F.M.": "FONDO DE APORTACIONES PARA EL FORTALECIMIENTO DE LOS MUNICIPIOS 2026",

  "F.G.P.": "FONDO GENERAL DE PARTICIPACIONES 2026"
};

// ==========================================
// NORMALIZAR CLAVES
// ==========================================

const normalizarFuente = (valor) => {
  return String(valor ?? "")
    .trim()
    .toUpperCase()
    .replace(/\s+/g, "");
};

function App() {
  const [datos, setDatos] = useState([]);
  const [pagina, setPagina] = useState(0);
  const [archivo, setArchivo] = useState("");

  const PERSONAS_POR_PAGINA = 5;

  // ==========================================
  // CARGAR ARCHIVO EXCEL
  // ==========================================

  const cargarExcel = (e) => {
    const file = e.target.files[0];

    if (!file) return;

    const reader = new FileReader();

    reader.onload = (event) => {
      try {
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

        // ==========================================
        // EXTRAER REGISTROS DESDE LA FILA 8
        // ==========================================

        let ultimaFuente = "";

        const registros = filas.slice(7)
          .map((fila, index) => {

            // Columna A: fuente de financiamiento
            const fuenteExcel = normalizarFuente(fila[0]);

            // Si existe una nueva fuente, actualizarla
            if (fuenteExcel !== "") {
              ultimaFuente = fuenteExcel;
            }

            return {
              id: index + 8,

              // Heredar la última fuente encontrada
              claveFuente: ultimaFuente,

              // Columnas C:P
              valores: Array.from(
                { length: 14 },
                (_, i) => fila[i + 2] ?? ""
              ),

              // Columna B: área
              area: String(fila[1] ?? "").trim()
            };
          })

          // Evitar filas sin área
          .filter(registro => registro.area !== "")

          // Evitar registros completamente vacíos
          .filter(registro =>
            registro.valores.some(v => String(v).trim() !== "")
          );

        if (registros.length === 0) {
          alert("No se encontraron registros válidos en la hoja BASE DATOS.");
          return;
        }

        setDatos(registros);
        setPagina(0);
        setArchivo(file.name);

      } catch (error) {
        console.error(error);
        alert("Ocurrió un error al leer el archivo Excel.");
      }
    };

    reader.readAsArrayBuffer(file);
  };

  // ==========================================
  // AGRUPAR POR ÁREA Y FUENTE
  // ==========================================

  const paginas = Object.entries(
    datos.reduce((grupos, registro) => {

      const area = registro.area.trim();

      const fuente = registro.claveFuente;

      const identificador = `${area}|||${fuente}`;

      if (!grupos[identificador]) {
        grupos[identificador] = {
          area,
          claveFuente: fuente,
          empleados: []
        };
      }

      grupos[identificador].empleados.push(registro);

      return grupos;

    }, {})
  ).flatMap(([identificador, grupo]) => {

    const totalPaginasArea = Math.ceil(
      grupo.empleados.length / PERSONAS_POR_PAGINA
    );

    return Array.from(
      { length: totalPaginasArea },
      (_, index) => ({

        identificador,

        area: grupo.area,

        claveFuente: grupo.claveFuente,

        personas: grupo.empleados.slice(
          index * PERSONAS_POR_PAGINA,
          (index + 1) * PERSONAS_POR_PAGINA
        ),

        numeroPagina: index + 1,

        totalPaginasArea

      })
    );
  });

  // ==========================================
  // CONTROL DE PÁGINAS
  // ==========================================

  const totalPaginas = paginas.length;

  const paginaActual = paginas[pagina];

  const personas = paginaActual?.personas ?? [];

  // ==========================================
  // IDENTIFICAR FUENTE DE FINANCIAMIENTO
  // ==========================================

  const claveFuente = paginaActual?.claveFuente ?? "";

  const fuenteFinanciamiento =
    FUENTES_FINANCIAMIENTO[claveFuente] ??
    `FUENTE DE FINANCIAMIENTO NO IDENTIFICADA (${claveFuente || "SIN CLAVE"})`;

  // ==========================================
  // IMPRIMIR
  // ==========================================

  const imprimir = () => {
    window.print();
  };

  // ==========================================
  // INTERFAZ PRINCIPAL
  // ==========================================

  return (
    <div className="aplicacion">

      {/* CONTROLES */}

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

            <button
              className="imprimir"
              onClick={imprimir}
            >
              Imprimir página
            </button>

          </div>
        )}

      </div>

      {/* DOCUMENTO */}

      {datos.length > 0 && paginaActual && (

        <div className="hoja" id="documento">

          {/* ENCABEZADO */}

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
                {" "}{fuenteFinanciamiento}.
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

          {/* TABLA */}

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

              {/* COMPLETAR CINCO FILAS */}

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

          {/* FIRMAS */}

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

      {/* MENSAJE INICIAL */}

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
