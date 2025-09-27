document.addEventListener("DOMContentLoaded", () => {
  let inventarioData = [];

  // Cargar inventario primero
  Papa.parse("inventario_papeleria.csv", {
    download: true,
    header: true,
    complete: function(results) {
      inventarioData = results.data.filter(p => p.producto);
      // Luego cargar ventas
      Papa.parse("ventas_papeleria.csv", {
        download: true,
        header: true,
        complete: function(results) {
          const ventas = results.data.filter(v => v.fecha);
          procesarVentas(ventas, inventarioData);
          mostrarInventario(inventarioData);
        }
      });
    }
  });
});

// 🎨 Paleta de colores pastel
const coloresPastel = [
  "#6FA8DC","#93C47D","#FFD966","#F6B26B",
  "#E06666","#8E7CC3","#C27BA0","#76A5AF","#D9D9D9"
];

function procesarVentas(ventas, inventario) {
  // === 1. Tendencia de ventas diarias ===
  const porFecha = {};
  ventas.forEach(v => {
    if(!porFecha[v.fecha]) porFecha[v.fecha] = 0;
    porFecha[v.fecha] += parseFloat(v.total);
  });

  const fechas = Object.keys(porFecha);
  const montos = Object.values(porFecha);

  new Chart(document.getElementById("ventasDiarias"), {
    type: 'line',
    data: {
      labels: fechas,
      datasets: [{
        label: 'Ventas Diarias',
        data: montos,
        borderColor: "#6FA8DC",
        backgroundColor: "#6FA8DC55",
        tension: 0.2,
        fill: true,
        pointBackgroundColor: "#6FA8DC", 
        pointBorderColor: "#3d85c6",
        pointRadius: 5,
        pointHoverRadius: 7
      }]
    },
    options: {
      maintainAspectRatio: false,
      responsive: true,
      interaction: {
        mode: 'nearest',
        intersect: false
      },
      plugins: {
        tooltip: {
          enabled: true,
          callbacks: {
            label: function(context) {
              const fecha = context.label;
              const valor = context.parsed.y; 
              return `${fecha}: $${valor.toFixed(2)} MXN`;
            }
          }
        }
      },
      scales: {
        y: {
          beginAtZero: true
        }
      }
    }
  });

  // Descripción ventas diarias
  const maxVenta = Math.max(...montos);
  const fechaMax = fechas[montos.indexOf(maxVenta)];
  document.getElementById("descVentasDiarias").innerText =
    `La tendencia de ventas muestra variaciones entre julio y septiembre. 
     El pico más alto ocurrió el ${fechaMax} con un total de $${maxVenta.toFixed(2)} MXN, 
     lo que coincide con la temporada de regreso a clases.`;

  // === 2. Ventas por categoría ===
  const porCategoria = {};
  ventas.forEach(v => {
    if(!porCategoria[v.categoria]) porCategoria[v.categoria] = 0;
    porCategoria[v.categoria] += parseFloat(v.total);
  });

  const categorias = Object.keys(porCategoria);
  const totalesCat = Object.values(porCategoria);
  const totalGeneral = totalesCat.reduce((a,b) => a+b, 0);
  const idxTopCat = totalesCat.indexOf(Math.max(...totalesCat));

  new Chart(document.getElementById("ventasCategorias"), {
    type: 'doughnut',
    data: {
      labels: categorias,
      datasets: [{
        label: 'Ventas por Categoría',
        data: totalesCat,
        backgroundColor: coloresPastel
      }]
    },
    options: {
      maintainAspectRatio: false,
      responsive: true,
      plugins: {
        tooltip: {
          callbacks: {
            label: function(context) {
              const label = context.label || '';
              const value = context.raw;
              const total = context.chart._metasets[0].total; 
              const porcentaje = ((value / total) * 100).toFixed(1);
              return `${label}: $${value.toFixed(2)} MXN (${porcentaje}%)`;
            }
          }
        }
      }
    }
  });

  // Descripción categorías
  document.getElementById("descCategorias").innerText =
    `La categoría con más ingresos fue "${categorias[idxTopCat]}" con $${totalesCat[idxTopCat].toFixed(2)} MXN, 
     representando el ${(totalesCat[idxTopCat]/totalGeneral*100).toFixed(1)}% del total.`;

  // === 3. Márgenes de ganancia ===
  const inventarioMap = {};
  inventario.forEach(p => {
    inventarioMap[p.producto] = {
      compra: parseFloat(p.precio_compra),
      venta: parseFloat(p.precio_venta),
      categoria: p.categoria
    };
  });

  const margenPorProducto = {};
  const margenPorCategoria = {};
  ventas.forEach(v => {
    const info = inventarioMap[v.producto];
    if(info) {
      const margenUnit = info.venta - info.compra;
      const margenTotal = margenUnit * parseInt(v.cantidad);
      if(!margenPorProducto[v.producto]) margenPorProducto[v.producto] = 0;
      margenPorProducto[v.producto] += margenTotal;

      if(!margenPorCategoria[info.categoria]) margenPorCategoria[info.categoria] = 0;
      margenPorCategoria[info.categoria] += margenTotal;
    }
  });

  const topMargen = Object.entries(margenPorProducto)
    .sort((a,b) => b[1] - a[1])
    .slice(0,10);

  new Chart(document.getElementById("margenesGanancia"), {
    type: 'bar',
    data: {
      labels: topMargen.map(x => x[0]),
      datasets: [{
        label: 'Margen de Ganancia (MXN)',
        data: topMargen.map(x => x[1]),
        backgroundColor: "#93C47D"
      }]
    },
    options: { 
      maintainAspectRatio: false,
      responsive: true,
      indexAxis: 'y' 
    }
  });

  // Descripción márgenes
  const topCat = Object.entries(margenPorCategoria).sort((a,b) => b[1]-a[1])[0];
  document.getElementById("descMargenes").innerText =
    `Los márgenes de ganancia más altos se encuentran en la categoría "${topCat[0]}", 
     con un total de $${topCat[1].toFixed(2)} MXN de utilidad.`;

  // === 4. Comparación de empleados ===
  const porEmpleado = {};
  ventas.forEach(v => {
    if(!porEmpleado[v.vendedor]) porEmpleado[v.vendedor] = 0;
    porEmpleado[v.vendedor] += parseFloat(v.total);
  });

  new Chart(document.getElementById("ventasEmpleados"), {
    type: 'bar',
    data: {
      labels: Object.keys(porEmpleado),
      datasets: [{
        label: 'Total Vendido',
        data: Object.values(porEmpleado),
        backgroundColor: ["#F6B26B", "#8E7CC3"]
      }]
    },
    options: {
      maintainAspectRatio: false,
      responsive: true
    }
  });

  // Descripción empleados
  const empleados = Object.keys(porEmpleado);
  const ventasEmp = Object.values(porEmpleado);
  const idxMax = ventasEmp.indexOf(Math.max(...ventasEmp));
  const idxMin = ventasEmp.indexOf(Math.min(...ventasEmp));
  document.getElementById("descEmpleados").innerText =
    `El mejor desempeño de ventas fue de ${empleados[idxMax]} con $${ventasEmp[idxMax].toFixed(2)} MXN, 
     comparado con ${empleados[idxMin]} que registró $${ventasEmp[idxMin].toFixed(2)} MXN.`;
}

function mostrarInventario(inventario) {
  const tbody = document.querySelector("#tablaInventario tbody");
  let hayAlertas = false;

  inventario.forEach(p => {
    if(parseInt(p.stock_actual) < parseInt(p.stock_minimo)) {
      hayAlertas = true;
      let row = `<tr>
        <td>${p.producto}</td>
        <td>${p.categoria}</td>
        <td>${p.stock_actual}</td>
        <td>${p.stock_minimo}</td>
      </tr>`;
      tbody.innerHTML += row;
    }
  });

  const desc = document.getElementById("descInventario");
  if(!hayAlertas) {
    desc.innerText = "Actualmente no hay productos por debajo del stock mínimo. Bien Hecho!";
  } else {
    desc.innerText = `Se detectaron productos por debajo del stock mínimo que requieren reorden inmediato.`;
  }
}