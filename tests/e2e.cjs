const { chromium } = require('playwright');
const out = process.env.SHOTS || '/tmp/claude-0/shots';
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  const p = await ctx.newPage();
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  const shot = (n) => p.screenshot({ path: `${out}/${n}.png` });
  const ok = (c, m) => { if (!c) throw new Error('FALHOU: ' + m); console.log('ok -', m); };

  await p.goto('http://localhost:4173/');
  await p.waitForTimeout(700); await shot('00-intro');
  await p.getByRole('button', { name: 'Entrar' }).waitFor({ timeout: 5000 });
  await shot('01-login');
  // validation
  await p.getByRole('button', { name: 'Entrar' }).click();
  ok(await p.getByText('Digite um e-mail válido.').isVisible(), 'valida e-mail vazio');
  await p.getByRole('button', { name: 'Criar uma conta' }).click();
  await p.getByLabel('Nome').fill('Enio Teste');
  await p.getByLabel('E-mail').fill('enio@teste.com');
  await p.getByLabel('Senha').fill('123');
  await p.getByRole('button', { name: 'Criar conta' }).click();
  ok(await p.getByText('pelo menos 8').isVisible(), 'valida senha curta');
  await p.getByLabel('Senha').fill('senhaforte1');
  await p.getByRole('button', { name: 'Criar conta' }).click();
  await p.getByText('Qual é o seu objetivo?').waitFor();
  await shot('02-onb-objetivo');
  ok(await p.getByRole('button', { name: 'Continuar' }).isDisabled(), 'continuar bloqueado sem escolha');
  await p.getByRole('button', { name: /Ganhar massa/ }).click();
  await p.getByRole('button', { name: 'Continuar' }).click();
  await p.getByRole('button', { name: /Intermediário/ }).click();
  await p.getByRole('button', { name: 'Continuar' }).click();
  await shot('03-onb-dias');
  await p.getByRole('button', { name: 'Continuar' }).click();
  await p.getByRole('button', { name: /^45/ }).click();
  await p.getByRole('button', { name: 'Continuar' }).click();
  await p.getByRole('button', { name: /Na academia/ }).click();
  await p.getByRole('button', { name: 'Continuar' }).click();
  await shot('04-onb-equip');
  await p.getByRole('button', { name: 'Continuar' }).click();
  await p.getByRole('button', { name: 'Abdômen', exact: true }).first().click();
  { // muscle focus is open to everyone
    const costas = p.getByRole('group', { name: 'Foco por músculo' }).getByRole('button', { name: 'Costas' });
    await costas.click();
    ok(await costas.getAttribute('aria-pressed') === 'true', 'foco por músculo liberado');
    ok(await p.getByText(/Premium/).count() === 0, 'nenhuma menção ao Premium no cadastro da rotina');
  }
  await p.getByRole('button', { name: 'Continuar' }).click();
  await p.getByRole('button', { name: 'Joelho' }).click();
  await shot('05-onb-limitacao');
  await p.getByRole('button', { name: 'Montar minha rotina' }).click();
  await p.waitForTimeout(500); await shot('06-montando');
  await p.getByRole('heading', { name: 'Minha rotina' }).waitFor({ timeout: 6000 });
  await p.waitForTimeout(600); await shot('07-rotina');
  ok(await p.getByText(/Exercícios que costumam forçar/).isVisible(), 'aviso de limitação aparece');
  { // anyone can swap an exercise of the routine
    const before = (await p.getByRole('button', { name: /^Trocar / }).first().getAttribute('aria-label')).replace('Trocar ', '');
    await p.getByRole('button', { name: /^Trocar / }).first().click();
    await p.getByRole('heading', { name: `Trocar ${before}` }).waitFor();
    const option = p.getByRole('dialog').locator('button.list-item').first();
    const after = await option.locator('h3').innerText();
    await p.waitForTimeout(300); await shot('07b-trocar');
    await option.click();
    await p.getByText('Exercício trocado.').waitFor();
    await p.waitForTimeout(400);
    ok(await p.getByRole('button', { name: `Trocar ${after}` }).count() >= 1 && await p.getByRole('button', { name: `Trocar ${before}` }).count() === 0, `troca liberada: ${before} -> ${after}`);
  }
  // exercise detail
  await p.getByRole('button', { name: /^Ver / }).first().click();
  await p.getByText('Como fazer').waitFor(); await p.waitForTimeout(400); await shot('08-exercicio');
  await p.mouse.move(195, 400); await p.mouse.wheel(0, 700); await p.waitForTimeout(600); await shot('08b-musculos'); await p.mouse.wheel(0, -2000);
  await p.getByRole('button', { name: 'Voltar' }).click();
  // home
  await p.getByRole('button', { name: 'Início' }).click();
  await p.waitForTimeout(800); await shot('09-inicio');
  // train
  await p.getByRole('button', { name: 'Treinar', exact: true }).click();
  await p.getByText(/Exercício 1 de/).waitFor(); await p.waitForTimeout(400); await shot('10-treino');
  const firstEx = (await p.locator('button.fig-stage').getAttribute('aria-label')).replace('Ver instruções de ', '');
  const total = parseInt((await p.getByText(/Exercício 1 de/).textContent()).match(/de (\d+)/)[1]);
  // first exercise: enter load if there is a kg field
  const kg = p.getByLabel('Carga da série 1');
  if (await kg.count()) await kg.fill('12,5');
  let guard = 0;
  while (guard++ < 400) {
    if (await p.getByRole('button', { name: 'Pular' }).isVisible().catch(() => false)) { if (guard === 2) await shot('11-descanso'); await p.getByRole('button', { name: 'Pular' }).click(); await p.waitForTimeout(350); continue; }
    if (await p.getByRole('button', { name: 'Concluir', exact: true }).isVisible().catch(() => false)) { await shot('12-cronometro'); await p.getByRole('button', { name: 'Concluir', exact: true }).click(); await p.getByRole('button', { name: 'Concluir', exact: true }).waitFor({ state: 'detached', timeout: 3000 }); await p.waitForTimeout(300); continue; }
    const fin = p.getByRole('button', { name: 'Finalizar treino' });
    if (await fin.isVisible().catch(() => false)) { await fin.click(); break; }
    const c = p.getByRole('button', { name: /^Concluir série/ });
    if (await c.isVisible().catch(() => false)) { await c.click(); await p.waitForTimeout(350); continue; }
    const s = p.getByRole('button', { name: /^Iniciar série/ });
    if (await s.isVisible().catch(() => false)) { await s.click(); await p.waitForTimeout(1300); continue; }
    await p.waitForTimeout(300);
  }
  await shot('debug-fim'); await p.getByText('Treino concluído').waitFor({ timeout: 5000 });
  await p.waitForTimeout(800); await shot('13-concluido');
  ok(await p.getByText('100%').isVisible(), 'todas as séries concluídas');
  await p.getByRole('button', { name: 'Difícil' }).click();
  await p.getByRole('button', { name: 'Ver evolução' }).click();
  await p.waitForTimeout(900); await shot('14-evolucao');
  ok(await p.getByRole('heading', { name: /^Treino [A-F] ·/ }).count() === 1, 'treino aparece no histórico');
  await p.getByRole('figure', { name: 'Treinos por semana' }).locator('svg path.chart-col').first().waitFor({ state: 'attached' });
  ok(await p.getByRole('figure', { name: 'Treinos por semana' }).locator('svg path.chart-col').count() >= 1, 'gráfico de frequência desenhado');
  { // touch/hover readout on the weekly chart
    const fig = p.getByRole('figure', { name: 'Treinos por semana' }); const bb = await fig.boundingBox();
    await p.mouse.move(bb.x + bb.width - 14, bb.y + bb.height / 2); await p.waitForTimeout(250);
    ok(/1 treino/.test(await fig.locator('.chart-tip').innerText()), 'leitura do gráfico ao tocar');
    await p.mouse.move(5, 5);
  }
  // weight
  await p.getByRole('button', { name: 'Registrar' }).click();
  await p.getByLabel('Peso (kg)').fill('72,4');
  await p.getByRole('button', { name: 'Salvar' }).click();
  await p.getByText('72,4 kg').first().waitFor();
  ok(true, 'peso registrado');
  await p.getByRole('button', { name: 'Registrar' }).click();
  await p.getByLabel('Peso (kg)').fill('71,9');
  await p.getByLabel('Data').fill(new Date(Date.now() + 86400000).toLocaleDateString('sv-SE'));
  await p.getByRole('button', { name: 'Salvar' }).click();
  ok(await p.getByText('Escolha uma data até hoje.').isVisible(), 'data futura recusada');
  await p.getByLabel('Data').fill(new Date(Date.now() - 7 * 86400000).toLocaleDateString('sv-SE'));
  await p.getByRole('button', { name: 'Salvar' }).click();
  await p.getByRole('figure', { name: 'Peso corporal ao longo do tempo' }).locator('circle.chart-dot').nth(1).waitFor({ state: 'attached' });
  ok(await p.getByRole('figure', { name: 'Peso corporal ao longo do tempo' }).locator('circle.chart-dot').count() === 2, 'gráfico de peso com os dois registros');
  await shot('14b-peso');
  // the exercise trained first now shows its progress as a chart
  await p.getByRole('button', { name: 'Rotina', exact: true }).click(); await p.waitForTimeout(500);
  for (const tab of await p.getByRole('tab').all()) { // open the day that has it
    await tab.click(); await p.waitForTimeout(350);
    if (await p.getByRole('button', { name: `Ver ${firstEx}` }).count()) break;
  }
  await p.getByRole('button', { name: `Ver ${firstEx}` }).first().click();
  await p.getByText('Meu progresso').waitFor();
  ok(await p.getByRole('figure', { name: new RegExp(`em cada treino de ${firstEx}`) }).count() === 1, 'progresso do exercício em gráfico');
  await p.getByRole('button', { name: 'Voltar' }).click(); await p.waitForTimeout(300);
  await p.getByRole('button', { name: 'Evolução', exact: true }).click(); await p.waitForTimeout(500);
  // everything that used to be Premium is open to everyone
  for (const t of ['Comparação: últimos', 'Séries por músculo', 'Recordes de carga']) ok(await p.getByText(t).first().isVisible(), `${t} liberado`);
  await p.getByRole('button', { name: '1 ano' }).click(); await p.waitForTimeout(300);
  ok(await p.getByRole('button', { name: '1 ano' }).getAttribute('aria-pressed') === 'true', 'período de 1 ano liberado');
  { const [dl] = await Promise.all([p.waitForEvent('download'), p.getByRole('button', { name: 'Baixar relatório' }).click()]);
    ok(/^forja-relatorio-.*\.csv$/.test(dl.suggestedFilename()), 'relatório CSV baixado'); }
  await p.waitForTimeout(600); await shot('15-evolucao-completa');
  ok(await p.getByText(/Premium/).count() === 0, 'nenhuma menção ao Premium na evolução');
  await p.getByRole('button', { name: 'Perfil', exact: true }).click();
  await p.waitForTimeout(700); await shot('17-perfil');
  ok(await p.getByText(/Premium|Assinatura|Plano gratuito/).count() === 0, 'perfil sem plano nem assinatura');
  // persistence: reload
  await p.reload(); await p.waitForTimeout(500);
  await p.getByRole('button', { name: 'Evolução', exact: true }).waitFor();
  ok(await p.getByText('1 treino registrado').isVisible(), 'dados persistem após recarregar');
  await p.goto('http://localhost:4173/#/premium'); await p.waitForTimeout(600);
  ok(await p.getByRole('button', { name: 'Treinar', exact: true }).isVisible() && await p.getByText(/Premium/).count() === 0, 'link antigo do Premium abre o início');
  await p.getByRole('button', { name: 'Perfil', exact: true }).click(); await p.waitForTimeout(400);
  await p.getByRole('button', { name: 'Sair' }).click();
  await p.getByRole('button', { name: 'Entrar' }).waitFor();
  await p.getByLabel('E-mail').fill('enio@teste.com'); await p.getByLabel('Senha').fill('errada123');
  await p.getByRole('button', { name: 'Entrar' }).click();
  await p.getByText('E-mail ou senha incorretos.').waitFor({ timeout: 4000 }); ok(true, 'senha errada recusada');
  await p.getByLabel('Senha').fill('senhaforte1'); await p.getByRole('button', { name: 'Entrar' }).click();
  await p.getByRole('button', { name: 'Evolução', exact: true }).waitFor();
  ok(true, 'login com a senha certa');
  // desktop
  await p.setViewportSize({ width: 1280, height: 820 }); await p.goto('http://localhost:4173/#/inicio'); await p.waitForTimeout(900); await shot('18-desktop');
  ok(errors.length === 0, 'sem erros no console: ' + errors.join(' | '));
  await b.close();
  console.log('E2E OK');
})().catch((e) => { console.error(e.message); process.exit(1); });
