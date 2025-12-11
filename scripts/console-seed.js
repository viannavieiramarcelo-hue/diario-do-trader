// =============================================================================
// SCRIPT DE POPULAÇÃO DE DADOS (COPY & PASTE) - COM RISCO/RETORNO 1:10 LIMITADO
// =============================================================================
// Instruções:
// 1. Rode o aplicativo com 'npm run dev'
// 2. Abra o DevTools (Ctrl+Shift+I ou F12)
// 3. Vá na aba "Console"
// 4. Copie TODO o código abaixo e cole no Console
// 5. Pressione Enter
// =============================================================================

(async () => {
  console.clear();
  console.log('🚀 Iniciando gerador de dados sintéticos com Risco/Retorno controlado...');

  // 1. Definições
  const ASSETS = {
    WDOFUT: { priceMin: 5000, priceMax: 5500, step: 0.5, tickValue: 10.0, costPerContract: 2.38, qtyMin: 1, qtyMax: 5, maxPnLPoints: 25, isDayTrade: true },
    WINFUT: { priceMin: 100000, priceMax: 140000, step: 5, tickValue: 0.20, costPerContract: 1.50, qtyMin: 1, qtyMax: 10, maxPnLPoints: 1500, isDayTrade: true },
    PETR4: { priceMin: 20.0, priceMax: 35.0, step: 0.01, tickValue: 1.0, costPerUnit: 0.05, qtyMin: 1, qtyMax: 100, maxPnLReais: 1000, isDayTrade: false }
  };
  const SETUPS = ['Pullback na EMA', 'Compra de H1', 'Compra de H2', 'Venda de L1', 'Venda de L2', 'Inside Bar'];
  
  // 2. Helpers
  const randomInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
  const randomFloat = (min, max) => Math.random() * (max - min) + min;
  const roundToStep = (v, s) => Math.round(v / s) * s;
  const randomElement = arr => arr[Math.floor(Math.random() * arr.length)];
  const formatDateTime = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')} ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}:${String(d.getSeconds()).padStart(2,'0')}`;

  // 3. Gerador
  function generateTrade(i, bias) {
    const name = randomElement(Object.keys(ASSETS));
    const a = ASSETS[name];
    const tipo = randomElement(['Compra','Venda']);
    const qty = randomInt(a.qtyMin, a.qtyMax);
    
    // Preços
    const entry = roundToStep(randomFloat(a.priceMin, a.priceMax), a.step);
    const maxMove = name === 'PETR4' ? a.maxPnLReais / qty : a.maxPnLPoints;
    
    // Resultado (com viés de tendência)
    const isWin = Math.random() < (0.5 + bias * 0.25);
    const move = roundToStep(randomFloat(a.step, maxMove), a.step) * (isWin ? 1 : -1);
    
    let exit = tipo === 'Compra' ? entry + move : entry - move;
    exit = Math.max(a.priceMin, Math.min(a.priceMax, roundToStep(exit, a.step)));
    
    // --> NEW: Stop & Target Logic
    let minStop, maxStop;
    if(name === 'WDOFUT') { minStop=2.0; maxStop=10.0; }
    else if(name === 'WINFUT') { minStop=50; maxStop=300; }
    else { minStop=0.10; maxStop=0.50; }
    
    const stopDist = roundToStep(randomFloat(minStop, maxStop), a.step);
    const rewardRatio = randomFloat(1.0, 10.0);
    const targetDist = roundToStep(stopDist * rewardRatio, a.step);
    
    let pStop, pAlvo;
    if(tipo === 'Compra') { pStop = entry - stopDist; pAlvo = entry + targetDist; }
    else { pStop = entry + stopDist; pAlvo = entry - targetDist; }
    
    pStop = Math.max(a.priceMin, Math.min(a.priceMax, pStop));
    pAlvo = Math.max(a.priceMin, Math.min(a.priceMax, pAlvo));
    
    // Custos e IR
    const cost = Math.round((name === 'PETR4' ? qty * a.costPerUnit : qty * a.costPerContract) * 100) / 100;
    const diff = tipo === 'Compra' ? exit - entry : entry - exit;
    const gross = diff * a.tickValue * qty / a.step;
    const irrf = a.isDayTrade && gross > 0 ? Math.round(gross * 0.01 * 100) / 100 : 0;
    
    // Datas
    const base = new Date(2025, randomInt(0,11), randomInt(1,28));
    while(base.getDay()===0||base.getDay()===6) base.setDate(base.getDate()+1); // Skip weekend
    
    const entryT = new Date(base); 
    entryT.setHours(randomInt(9,16), randomInt(0,59), randomInt(0,59));
    
    let exitT = new Date(entryT);
    if(a.isDayTrade) { 
        exitT.setMinutes(exitT.getMinutes() + randomInt(1,180)); 
        if(exitT.getHours()>17) exitT.setHours(17,randomInt(0,30));
    } else { 
        exitT.setDate(exitT.getDate() + randomInt(1,60)); 
        while(exitT.getDay()===0||exitT.getDay()===6) exitT.setDate(exitT.getDate()+1); 
        exitT.setHours(randomInt(9,17), randomInt(0,59)); 
    }

    return { 
        ativo: name, tipo: tipo, quantidade: qty, 
        preco_entrada: entry, preco_saida: exit, 
        preco_alvo: pAlvo, preco_stop: pStop,
        datetime_entrada: formatDateTime(entryT), 
        datetime_saida: formatDateTime(exitT), 
        custo_operacional: cost, irrf_descontado: irrf, 
        setup: randomElement(SETUPS), 
        notas: `Trade #${i+1} (R:R ${rewardRatio.toFixed(1)})`, 
        screenshot_path: null 
    };
  }

  // 4. Execução
  const trades = [];
  console.log('🎲 Gerando 500 trades com tendências variáveis...');
  
  for(let p = 0; p < 10; p++) {
    // Viés de tendência alterna
    const bias = p%3===0 ? 0.4 : p%3===1 ? -0.4 : 0; 
    for(let i = p*50; i < (p+1)*50; i++) trades.push(generateTrade(i, bias));
  }
  
  trades.sort((a,b) => new Date(a.datetime_entrada) - new Date(b.datetime_entrada));

  console.log('💾 Inserindo no banco de dados...');
  let ok = 0, err = 0;
  
  for(let i = 0; i < trades.length; i++) {
    try { 
        await window.api.addTrade(trades[i]); 
        ok++; 
    } catch(e) { 
        err++; 
        console.error(e); 
    }
    if((i+1) % 100 === 0) console.log(`... ${i+1} processados`);
  }

  console.log(`\n🎉 CONCLUÍDO!`);
  console.log(`✅ Sucesso: ${ok}`);
  console.log(`❌ Falhas: ${err}`);
  console.log('👉 Recarregue a página (Ctrl+R) para ver os dados de 2025.');
})();
