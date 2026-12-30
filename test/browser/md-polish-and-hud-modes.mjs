import assert from 'node:assert/strict';
import { buildStandaloneMarkdownPolishScript } from '../../dist/md-polish.js';

export async function runMdPolishAndHudModesChecks(ctx) {
  const { main, check, until } = ctx;

  await check('Markdown 纯 CSS 排版优化仅作用聊天气泡，不误伤宿主 UI，关闭即 0 残留清理', async () => {
    await main.send('Page.bringToFront');
    const tree = await main.send('Page.getFrameTree');
    const iso = await main.send('Page.createIsolatedWorld', {
      frameId: tree.frameTree.frame.id,
      worldName: 'GRAVITYBOX-hud-v1',
    });

    await main.evaluate(`(() => {
      const root = document.createElement('div');
      root.id = 'gb-md-e2e-fixture';
      root.setAttribute('data-testid', 'sidebar-split');
      root.style.cssText = 'display:flex;gap:16px;padding:12px;';

      const splitLeftSidebar = document.createElement('div');
      splitLeftSidebar.id = 'gb-md-split-sidebar';
      const splitSidebarMd = document.createElement('div');
      splitSidebarMd.className = 'markdown';
      const splitSidebarP = document.createElement('p');
      splitSidebarP.id = 'gb-md-split-sidebar-p';
      splitSidebarP.textContent = 'Split left sidebar text';
      splitSidebarMd.appendChild(splitSidebarP);
      splitLeftSidebar.appendChild(splitSidebarMd);

      const splitDivider = document.createElement('div');
      const mainPane = document.createElement('div');
      mainPane.style.cssText = 'display:flex;gap:16px;';

      const sidebar = document.createElement('aside');
      sidebar.id = 'gb-md-sidebar';
      const sMd = document.createElement('div');
      sMd.className = 'markdown';
      const sP = document.createElement('p');
      sP.id = 'gb-md-sidebar-p';
      sP.textContent = 'Sidebar text';
      sMd.appendChild(sP);
      sidebar.appendChild(sMd);

      const chat = document.createElement('div');
      chat.setAttribute('data-message-author-role', 'assistant');
      const md = document.createElement('div');
      md.id = 'gb-md-chat-root';
      md.className = 'markdown';
      const h2 = document.createElement('h2');
      h2.id = 'gb-md-h2';
      h2.textContent = 'Section Heading';
      const p = document.createElement('p');
      p.id = 'gb-md-p';
      p.append('Body prose with ');
      const inlineCode = document.createElement('code');
      inlineCode.id = 'gb-md-inline-code';
      inlineCode.textContent = 'inline()';
      p.appendChild(inlineCode);
      const pre = document.createElement('pre');
      pre.id = 'gb-md-pre';
      const blockCode = document.createElement('code');
      blockCode.textContent = 'const x = 1;';
      pre.appendChild(blockCode);
      const richPre = document.createElement('pre');
      richPre.id = 'gb-md-rich-pre';
      const richCard = document.createElement('div');
      richCard.id = 'gb-md-rich-pre-card';
      richCard.className = 'border bg-muted';
      richCard.style.backgroundColor = 'rgb(210, 210, 210)';
      const richHdr = document.createElement('div');
      richHdr.id = 'gb-md-rich-pre-hdr';
      richHdr.className = 'border-b';
      richHdr.style.backgroundColor = 'rgb(200, 200, 200)';
      richHdr.textContent = 'ts';
      const richBody = document.createElement('div');
      richBody.id = 'gb-md-rich-pre-body';
      richBody.style.backgroundColor = 'rgb(215, 215, 215)';
      const richCode = document.createElement('code');
      richCode.textContent = 'const y = 2;';
      richBody.appendChild(richCode);
      richCard.append(richHdr, richBody);
      richPre.appendChild(richCard);
      const bq = document.createElement('blockquote');
      bq.id = 'gb-md-bq';
      const bqP = document.createElement('p');
      bqP.textContent = 'Quoted note';
      bq.appendChild(bqP);
      const alertBox = document.createElement('div');
      alertBox.id = 'gb-md-alert';
      alertBox.className = 'markdown-alert markdown-alert-tip';
      const alertTitle = document.createElement('p');
      alertTitle.id = 'gb-md-alert-tip-title';
      alertTitle.className = 'markdown-alert-title';
      alertTitle.textContent = 'Tip';
      alertBox.appendChild(alertTitle);
      const alertWarn = document.createElement('div');
      alertWarn.id = 'gb-md-alert-warn';
      alertWarn.className = 'markdown-alert markdown-alert-warning';
      const alertWarnTitle = document.createElement('p');
      alertWarnTitle.id = 'gb-md-alert-warn-title';
      alertWarnTitle.className = 'markdown-alert-title';
      alertWarnTitle.textContent = 'Warning';
      alertWarn.appendChild(alertWarnTitle);
      const table = document.createElement('table');
      table.id = 'gb-md-table';
      const tr = document.createElement('tr');
      const td = document.createElement('td');
      td.id = 'gb-md-td';
      td.textContent = '1234';
      tr.appendChild(td);
      table.appendChild(tr);
      const wrappedTableCard = document.createElement('div');
      wrappedTableCard.className = 'agy-md-table md-table-frame';
      const wrappedTableHost = document.createElement('div');
      wrappedTableHost.className = 'md-table-host';
      const wrappedTableScroll = document.createElement('div');
      wrappedTableScroll.id = 'gb-md-wrapped-scroll';
      wrappedTableScroll.className = 'md-table-scroll';
      const wrappedTable = document.createElement('table');
      wrappedTable.id = 'gb-md-wrapped-table';
      wrappedTable.className = 'md-table-el';
      const wTbody = document.createElement('tbody');
      const wTr = document.createElement('tr');
      wTr.style.backgroundColor = 'rgb(220, 220, 220)';
      const wTd = document.createElement('td');
      wTd.id = 'gb-md-wrapped-td';
      wTd.textContent = 'Row';
      wTr.appendChild(wTd);
      wTbody.appendChild(wTr);
      wrappedTable.appendChild(wTbody);
      wrappedTableScroll.appendChild(wrappedTable);
      wrappedTableHost.appendChild(wrappedTableScroll);
      wrappedTableCard.appendChild(wrappedTableHost);
      const combinedTableCard = document.createElement('div');
      combinedTableCard.id = 'gb-md-combined-frame';
      combinedTableCard.className = 'agy-md-table md-table-frame md-table-host';
      const combinedTableScroll = document.createElement('div');
      combinedTableScroll.id = 'gb-md-combined-scroll';
      combinedTableScroll.className = 'md-table-scroll';
      const combinedTable = document.createElement('table');
      combinedTable.id = 'gb-md-combined-table';
      combinedTable.className = 'md-table-el';
      const cTbody = document.createElement('tbody');
      const cTr = document.createElement('tr');
      const cTd = document.createElement('td');
      cTd.textContent = 'Combined';
      cTr.appendChild(cTd);
      cTbody.appendChild(cTr);
      combinedTable.appendChild(cTbody);
      combinedTableScroll.appendChild(combinedTable);
      combinedTableCard.appendChild(combinedTableScroll);
      const standaloneTableHost = document.createElement('div');
      standaloneTableHost.className = 'md-table-host';
      const standaloneTableScroll = document.createElement('div');
      standaloneTableScroll.id = 'gb-md-standalone-scroll';
      standaloneTableScroll.className = 'md-table-scroll';
      const standaloneTable = document.createElement('table');
      standaloneTable.className = 'md-table-el';
      standaloneTableScroll.appendChild(standaloneTable);
      standaloneTableHost.appendChild(standaloneTableScroll);
      const scrollOuterHost = document.createElement('div');
      scrollOuterHost.className = 'md-table-host';
      const scrollOuter = document.createElement('div');
      scrollOuter.id = 'gb-md-scroll-outer';
      scrollOuter.className = 'md-table-scroll';
      const innerFrame = document.createElement('div');
      innerFrame.id = 'gb-md-inner-frame';
      innerFrame.className = 'agy-md-table md-table-frame';
      const innerFrameTable = document.createElement('table');
      innerFrameTable.className = 'md-table-el';
      innerFrame.appendChild(innerFrameTable);
      scrollOuter.appendChild(innerFrame);
      scrollOuterHost.appendChild(scrollOuter);
      const taskUl = document.createElement('ul');
      taskUl.id = 'gb-md-task-ul';
      taskUl.className = 'contains-task-list';
      const taskDone = document.createElement('li');
      taskDone.id = 'gb-md-task-done';
      taskDone.className = 'task-list-item';
      const cbDone = document.createElement('input');
      cbDone.id = 'gb-md-cb-done';
      cbDone.type = 'checkbox';
      cbDone.disabled = true;
      cbDone.checked = true;
      taskDone.append(cbDone, 'Completed step');
      const taskTodo = document.createElement('li');
      taskTodo.id = 'gb-md-task-todo';
      taskTodo.className = 'task-list-item';
      const cbTodo = document.createElement('input');
      cbTodo.id = 'gb-md-cb-todo';
      cbTodo.type = 'checkbox';
      cbTodo.disabled = true;
      taskTodo.append(cbTodo, 'Pending step');
      taskUl.append(taskDone, taskTodo);
      const nativeTaskUl = document.createElement('ul');
      nativeTaskUl.id = 'gb-md-native-task-ul';
      const nativeDone = document.createElement('li');
      nativeDone.id = 'gb-md-native-task-done';
      nativeDone.style.cssText = 'display:flex;align-items:center;gap:8px;';
      const nativeDoneIcon = document.createElement('span');
      nativeDoneIcon.id = 'gb-md-native-cb-done';
      nativeDoneIcon.className = 'rounded-full border border-blue-500';
      const svgNs = 'http://www.w3.org/2000/svg';
      const checkSvg = document.createElementNS(svgNs, 'svg');
      const checkPath = document.createElementNS(svgNs, 'path');
      checkPath.setAttribute('d', 'M5 12l5 5L20 7');
      checkSvg.appendChild(checkPath);
      nativeDoneIcon.appendChild(checkSvg);
      const nativeDoneText = document.createElement('span');
      nativeDoneText.id = 'gb-md-native-task-done-text';
      nativeDoneText.textContent = 'Native completed step';
      nativeDone.append(nativeDoneIcon, nativeDoneText);
      const nativeTodo = document.createElement('li');
      nativeTodo.id = 'gb-md-native-task-todo';
      nativeTodo.style.cssText = 'display:flex;align-items:center;gap:8px;';
      const nativeTodoIcon = document.createElement('span');
      nativeTodoIcon.id = 'gb-md-native-cb-todo';
      nativeTodoIcon.className = 'rounded-full border border-blue-500';
      const nativeTodoText = document.createElement('span');
      nativeTodoText.id = 'gb-md-native-task-todo-text';
      nativeTodoText.textContent = 'Native pending step';
      nativeTodo.append(nativeTodoIcon, nativeTodoText);
      nativeTaskUl.append(nativeDone, nativeTodo);
      md.append(
        h2,
        p,
        pre,
        richPre,
        bq,
        alertBox,
        alertWarn,
        table,
        wrappedTableCard,
        combinedTableCard,
        standaloneTableHost,
        scrollOuterHost,
        taskUl,
        nativeTaskUl,
      );
      chat.appendChild(md);

      const artifactView = document.createElement('div');
      artifactView.setAttribute('data-testid', 'artifact-view');
      const artHeader = document.createElement('div');
      artHeader.setAttribute('data-testid', 'artifact-editor-header');
      const artHeaderP = document.createElement('p');
      artHeaderP.id = 'gb-md-art-header-p';
      artHeaderP.textContent = 'Artifact Title';
      artHeader.appendChild(artHeaderP);
      const artBody = document.createElement('div');
      artBody.setAttribute('data-markdown-root', '');
      const artP = document.createElement('p');
      artP.id = 'gb-md-art-p';
      artP.textContent = 'Artifact body text';
      artBody.appendChild(artP);
      artifactView.append(artHeader, artBody);

      const composer = document.createElement('div');
      composer.className = 'surface-composer';
      composer.setAttribute('data-testid', 'agent-input-box');
      const compEditor = document.createElement('div');
      compEditor.id = 'gb-md-composer-editor';
      compEditor.setAttribute('contenteditable', 'true');
      const compP = document.createElement('p');
      compP.id = 'gb-md-composer-p';
      compP.textContent = 'Draft prompt';
      compEditor.appendChild(compP);
      composer.appendChild(compEditor);

      const term = document.createElement('div');
      term.className = 'xterm';
      const termPre = document.createElement('pre');
      termPre.id = 'gb-md-term-pre';
      termPre.textContent = '$ ls';
      term.appendChild(termPre);

      mainPane.append(sidebar, chat, artifactView, composer, term);
      root.append(splitLeftSidebar, splitDivider, mainPane);
      document.body.appendChild(root);
    })()`);

    try {
      const before = await main.evaluate(`(() => {
        const cs = (id) => getComputedStyle(document.getElementById(id));
        return {
          styleCount: document.querySelectorAll('#gb-md-polish').length,
          chatCodeRadius: cs('gb-md-inline-code').borderTopLeftRadius,
          chatBqBorder: cs('gb-md-bq').borderLeftWidth,
          splitSidebarLineHeight: cs('gb-md-split-sidebar-p').lineHeight,
          sidebarLineHeight: cs('gb-md-sidebar-p').lineHeight,
          composerLineHeight: cs('gb-md-composer-p').lineHeight,
          artHeaderLineHeight: cs('gb-md-art-header-p').lineHeight,
          termRadius: cs('gb-md-term-pre').borderTopLeftRadius,
        };
      })()`);
      assert.equal(before.styleCount, 0);

      // Enable via standalone isolated-world script (same path as HudCoordinator.syncMarkdownPolishInSession)
      await main.evaluate(buildStandaloneMarkdownPolishScript(true), iso.executionContextId);
      const enabled = await main.evaluate('globalThis.__GRAVITYBOX_MD_POLISH__?.isActive?.()', iso.executionContextId);
      assert.equal(enabled, true);

      const afterOn = await main.evaluate(`(() => {
        const cs = (id) => getComputedStyle(document.getElementById(id));
        return {
          styleCount: document.querySelectorAll('#gb-md-polish').length,
          chatH2Border: parseFloat(cs('gb-md-h2').borderBottomWidth),
          chatCodeRadius: parseFloat(cs('gb-md-inline-code').borderTopLeftRadius),
          chatPreRadius: parseFloat(cs('gb-md-pre').borderTopLeftRadius),
          richPrePad: parseFloat(cs('gb-md-rich-pre').paddingTop),
          richPreCardRadius: parseFloat(cs('gb-md-rich-pre-card').borderTopLeftRadius),
          richPreCardBg: cs('gb-md-rich-pre-card').backgroundColor,
          richPreHdrPos: cs('gb-md-rich-pre-hdr').position,
          richPreHdrBg: cs('gb-md-rich-pre-hdr').backgroundColor,
          richPreBodyBg: cs('gb-md-rich-pre-body').backgroundColor,
          chatBqBorder: parseFloat(cs('gb-md-bq').borderLeftWidth),
          alertBorder: parseFloat(cs('gb-md-alert').borderLeftWidth),
          alertTipColor: cs('gb-md-alert-tip-title').color,
          alertWarnColor: cs('gb-md-alert-warn-title').color,
          chatTdPad: parseFloat(cs('gb-md-td').paddingLeft),
          chatTdNumeric: cs('gb-md-td').fontVariantNumeric,
          wrappedScrollBorder: parseFloat(cs('gb-md-wrapped-scroll').borderTopWidth),
          wrappedScrollMargin: parseFloat(cs('gb-md-wrapped-scroll').marginTop),
          wrappedTableBorder: parseFloat(cs('gb-md-wrapped-table').borderTopWidth),
          wrappedTableMargin: parseFloat(cs('gb-md-wrapped-table').marginTop),
          wrappedTdBg: cs('gb-md-wrapped-td').backgroundColor,
          combinedFrameBorder: parseFloat(cs('gb-md-combined-frame').borderTopWidth),
          combinedScrollBorder: parseFloat(cs('gb-md-combined-scroll').borderTopWidth),
          combinedScrollMargin: parseFloat(cs('gb-md-combined-scroll').marginTop),
          combinedScrollShadow: cs('gb-md-combined-scroll').boxShadow,
          standaloneScrollBorder: parseFloat(cs('gb-md-standalone-scroll').borderTopWidth),
          standaloneScrollRadius: parseFloat(cs('gb-md-standalone-scroll').borderTopLeftRadius),
          scrollOuterBorder: parseFloat(cs('gb-md-scroll-outer').borderTopWidth),
          innerFrameBorder: parseFloat(cs('gb-md-inner-frame').borderTopWidth),
          innerFrameMargin: parseFloat(cs('gb-md-inner-frame').marginTop),
          innerFrameShadow: cs('gb-md-inner-frame').boxShadow,
          taskListStyle: cs('gb-md-task-ul').listStyleType,
          taskDoneDeco: cs('gb-md-task-done').textDecorationLine,
          taskTodoDeco: cs('gb-md-task-todo').textDecorationLine,
          cbDoneOpacity: parseFloat(cs('gb-md-cb-done').opacity),
          cbDoneBg: cs('gb-md-cb-done').backgroundColor,
          cbTodoBg: cs('gb-md-cb-todo').backgroundColor,
          cbDoneAfterBorder: getComputedStyle(document.getElementById('gb-md-cb-done'), '::after').borderLeftColor,
          nativeCbDoneBg: cs('gb-md-native-cb-done').backgroundColor,
          nativeCbTodoBg: cs('gb-md-native-cb-todo').backgroundColor,
          nativeDoneTextDeco: cs('gb-md-native-task-done-text').textDecorationLine,
          nativeTodoTextDeco: cs('gb-md-native-task-todo-text').textDecorationLine,
          artBodyLineHeight: parseFloat(cs('gb-md-art-p').lineHeight),
          artHeaderLineHeight: cs('gb-md-art-header-p').lineHeight,
          splitSidebarLineHeight: cs('gb-md-split-sidebar-p').lineHeight,
          sidebarLineHeight: cs('gb-md-sidebar-p').lineHeight,
          composerLineHeight: cs('gb-md-composer-p').lineHeight,
          termRadius: cs('gb-md-term-pre').borderTopLeftRadius,
        };
      })()`);
      assert.equal(afterOn.styleCount, 1);
      assert.ok(afterOn.chatH2Border >= 1, `expected h2 bottom anchor border, got ${afterOn.chatH2Border}`);
      assert.ok(afterOn.chatCodeRadius >= 4, `expected inline code radius, got ${afterOn.chatCodeRadius}`);
      assert.ok(afterOn.chatPreRadius >= 8, `expected pre radius, got ${afterOn.chatPreRadius}`);
      assert.equal(afterOn.richPrePad, 0, `wrapped rich pre must avoid double padding, got ${afterOn.richPrePad}`);
      assert.ok(
        afterOn.richPreCardRadius >= 8,
        `wrapped rich pre card must have rounded radius, got ${afterOn.richPreCardRadius}`,
      );
      assert.equal(
        afterOn.richPreHdrPos,
        'sticky',
        `wrapped rich pre header should be sticky, got ${afterOn.richPreHdrPos}`,
      );
      assert.notEqual(
        afterOn.richPreCardBg,
        'rgb(210, 210, 210)',
        `wrapped rich pre card must override heavy host bg-muted, got ${afterOn.richPreCardBg}`,
      );
      assert.notEqual(
        afterOn.richPreHdrBg,
        'rgb(200, 200, 200)',
        `wrapped rich pre header must use refined header tint, got ${afterOn.richPreHdrBg}`,
      );
      assert.equal(
        afterOn.richPreBodyBg,
        'rgba(0, 0, 0, 0)',
        `wrapped rich pre body wrapper must stay transparent over card surface, got ${afterOn.richPreBodyBg}`,
      );
      assert.ok(afterOn.chatBqBorder >= 2, `expected blockquote left bar, got ${afterOn.chatBqBorder}`);
      assert.ok(afterOn.alertBorder >= 2, `expected markdown-alert left bar, got ${afterOn.alertBorder}`);
      assert.notEqual(
        afterOn.alertTipColor,
        afterOn.alertWarnColor,
        'Tip and Warning alerts must use distinct semantic colors',
      );
      assert.ok(afterOn.chatTdPad >= 6, `expected table cell padding, got ${afterOn.chatTdPad}`);
      assert.ok(
        afterOn.chatTdNumeric.includes('tabular-nums'),
        `expected tabular-nums in table cells, got ${afterOn.chatTdNumeric}`,
      );
      assert.equal(
        afterOn.wrappedScrollBorder,
        0,
        `inner .md-table-scroll inside .md-table-frame must not draw nested border, got ${afterOn.wrappedScrollBorder}`,
      );
      assert.equal(
        afterOn.wrappedScrollMargin,
        0,
        `inner .md-table-scroll inside .md-table-frame must not add nested margin, got ${afterOn.wrappedScrollMargin}`,
      );
      assert.equal(
        afterOn.wrappedTableBorder,
        0,
        `wrapped host table must not get nested double border, got ${afterOn.wrappedTableBorder}`,
      );
      assert.equal(
        afterOn.wrappedTableMargin,
        0,
        `wrapped host table must not get extra inner margin, got ${afterOn.wrappedTableMargin}`,
      );
      assert.equal(
        afterOn.wrappedTdBg,
        'rgba(0, 0, 0, 0)',
        `table body cells must stay clean transparent, got ${afterOn.wrappedTdBg}`,
      );
      assert.equal(
        afterOn.combinedFrameBorder,
        1,
        `combined .agy-md-table.md-table-frame.md-table-host must draw the single outer border, got ${afterOn.combinedFrameBorder}`,
      );
      assert.equal(
        afterOn.combinedScrollBorder,
        0,
        `inner .md-table-scroll inside combined .md-table-frame.md-table-host must not draw nested border, got ${afterOn.combinedScrollBorder}`,
      );
      assert.equal(
        afterOn.combinedScrollMargin,
        0,
        `inner .md-table-scroll inside combined .md-table-frame.md-table-host must not add nested margin, got ${afterOn.combinedScrollMargin}`,
      );
      assert.equal(
        afterOn.combinedScrollShadow,
        'none',
        `inner .md-table-scroll inside combined .md-table-frame.md-table-host must not draw nested shadow, got ${afterOn.combinedScrollShadow}`,
      );
      assert.equal(
        afterOn.standaloneScrollBorder,
        1,
        `standalone .md-table-host > .md-table-scroll without .md-table-frame should keep outer border, got ${afterOn.standaloneScrollBorder}`,
      );
      assert.ok(
        afterOn.standaloneScrollRadius >= 8,
        `standalone .md-table-host > .md-table-scroll should keep rounded corners, got ${afterOn.standaloneScrollRadius}`,
      );
      assert.equal(
        afterOn.scrollOuterBorder,
        1,
        `outer .md-table-host > .md-table-scroll must draw the single outer border, got ${afterOn.scrollOuterBorder}`,
      );
      assert.equal(
        afterOn.innerFrameBorder,
        0,
        `nested .agy-md-table.md-table-frame inside .md-table-scroll must not draw a second border, got ${afterOn.innerFrameBorder}`,
      );
      assert.equal(
        afterOn.innerFrameMargin,
        0,
        `nested .agy-md-table.md-table-frame inside .md-table-scroll must not add inner margin, got ${afterOn.innerFrameMargin}`,
      );
      assert.equal(
        afterOn.innerFrameShadow,
        'none',
        `nested .agy-md-table.md-table-frame inside .md-table-scroll must not draw inner shadow, got ${afterOn.innerFrameShadow}`,
      );
      assert.equal(
        afterOn.taskListStyle,
        'none',
        `task list should hide duplicate bullet, got ${afterOn.taskListStyle}`,
      );
      assert.ok(
        afterOn.taskDoneDeco.includes('line-through'),
        `completed task should have line-through, got ${afterOn.taskDoneDeco}`,
      );
      assert.ok(
        !afterOn.taskTodoDeco.includes('line-through'),
        `pending task must not have line-through, got ${afterOn.taskTodoDeco}`,
      );
      assert.equal(
        afterOn.cbDoneOpacity,
        1,
        `disabled checked checkbox must stay full opacity, got ${afterOn.cbDoneOpacity}`,
      );
      assert.notEqual(afterOn.cbDoneBg, afterOn.cbTodoBg, 'checked and unchecked checkboxes must be visually distinct');
      assert.equal(
        afterOn.cbDoneAfterBorder,
        'rgb(255, 255, 255)',
        `checked checkmark must be crisp white, got ${afterOn.cbDoneAfterBorder}`,
      );
      assert.notEqual(
        afterOn.nativeCbDoneBg,
        afterOn.nativeCbTodoBg,
        'Antigravity circular task badges must distinguish checked vs unchecked background',
      );
      assert.ok(
        afterOn.nativeDoneTextDeco.includes('line-through'),
        `Antigravity flex completed task text must get strikethrough, got ${afterOn.nativeDoneTextDeco}`,
      );
      assert.ok(
        !afterOn.nativeTodoTextDeco.includes('line-through'),
        `Antigravity flex pending task text must not get strikethrough, got ${afterOn.nativeTodoTextDeco}`,
      );
      assert.ok(
        afterOn.artBodyLineHeight >= 22,
        `expected comfortable artifact markdown line-height, got ${afterOn.artBodyLineHeight}`,
      );
      // Host UI must be completely unaffected (including left pane of [data-testid="sidebar-split"])
      assert.equal(afterOn.splitSidebarLineHeight, before.splitSidebarLineHeight);
      assert.equal(afterOn.artHeaderLineHeight, before.artHeaderLineHeight);
      assert.equal(afterOn.sidebarLineHeight, before.sidebarLineHeight);
      assert.equal(afterOn.composerLineHeight, before.composerLineHeight);
      assert.equal(afterOn.termRadius, before.termRadius);

      // Disable via isolated world API -> 0 residue
      const disabled = await main.evaluate('globalThis.__GRAVITYBOX_MD_POLISH__?.apply(false)', iso.executionContextId);
      assert.equal(disabled, false);
      const afterOff = await main.evaluate(`({
        styleCount: document.querySelectorAll('#gb-md-polish').length,
        chatCodeRadius: getComputedStyle(document.getElementById('gb-md-inline-code')).borderTopLeftRadius,
      })`);
      assert.equal(afterOff.styleCount, 0);
      assert.equal(afterOff.chatCodeRadius, before.chatCodeRadius);
    } finally {
      await main.evaluate('globalThis.__GRAVITYBOX_MD_POLISH__?.remove?.()', iso.executionContextId).catch(() => {});
      await main.evaluate('document.getElementById("gb-md-e2e-fixture")?.remove()').catch(() => {});
    }
  });

  await check('HUD 三种布局切换（Embedded/Docked/Capsule）、自动回退与 Composer 输入/焦点/发送零破坏', async () => {
    await main.send('Page.bringToFront');
    const tree = await main.send('Page.getFrameTree');
    const iso = await main.send('Page.createIsolatedWorld', {
      frameId: tree.frameTree.frame.id,
      worldName: 'GRAVITYBOX-hud-v1',
    });

    await main.evaluate(`(() => {
      const convView = document.createElement('div');
      convView.id = 'hud-modes-e2e';
      convView.setAttribute('data-testid', 'conversation-view');
      convView.setAttribute('data-cascade-id', 'cascade-modes-e2e');
      convView.setAttribute('data-conversation-id', '91a7a5c8-9a21-48f6-b2c1-82b8d5f81001');
      convView.style.cssText = 'position:relative;display:flex;flex-direction:column;width:640px;margin:140px auto 20px;';

      const box = document.createElement('div');
      box.setAttribute('data-testid', 'agent-input-box');
      box.style.cssText = 'display:flex;flex-direction:column;width:100%;';

      const composer = document.createElement('div');
      composer.id = 'hud-modes-composer';
      composer.className = 'surface-composer';
      composer.style.cssText = 'display:flex;flex-direction:column;justify-content:space-between;width:100%;min-height:92px;padding:10px 12px 8px;border:1px solid rgba(0,0,0,0.12);border-radius:18px;box-sizing:border-box;background:#fff;overflow:hidden;backdrop-filter:blur(12px);';

      const editor = document.createElement('div');
      editor.id = 'hud-modes-editor';
      editor.setAttribute('contenteditable', 'true');
      editor.setAttribute('aria-label', 'Message input');
      editor.style.cssText = 'min-height:36px;outline:none;font-size:14px;';
      editor.textContent = 'Hello';

      const toolbar = document.createElement('div');
      toolbar.id = 'hud-modes-toolbar';
      toolbar.setAttribute('data-testid', 'composer-toolbar');
      toolbar.style.cssText = 'display:flex;flex-direction:row;align-items:center;justify-content:space-between;gap:8px;width:100%;height:30px;margin-top:8px;box-sizing:border-box;';

      const leftGroup = document.createElement('div');
      leftGroup.style.cssText = 'display:flex;flex-direction:row;align-items:center;gap:6px;flex:1 1 0%;min-width:0;';
      const modelBtn = document.createElement('button');
      modelBtn.type = 'button';
      modelBtn.setAttribute('data-testid', 'model-selector-trigger');
      modelBtn.setAttribute('data-model-id', 'gemini-4-argon');
      modelBtn.style.cssText = 'flex:0 0 auto;height:24px;padding:0 8px;font-size:12px;';
      modelBtn.textContent = 'Gemini 4';
      leftGroup.appendChild(modelBtn);

      const sendBtn = document.createElement('button');
      sendBtn.id = 'hud-modes-send';
      sendBtn.type = 'button';
      sendBtn.setAttribute('data-testid', 'input-send-button');
      sendBtn.style.cssText = 'flex:0 0 auto;width:32px;height:26px;';
      sendBtn.textContent = '↑';

      window.__gbModesSent = [];
      editor.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
          e.preventDefault();
          window.__gbModesSent.push({ via: 'enter', text: editor.textContent });
        }
      });
      sendBtn.addEventListener('click', () => {
        window.__gbModesSent.push({ via: 'click', text: editor.textContent });
      });

      toolbar.append(leftGroup, sendBtn);
      composer.append(editor, toolbar);
      box.appendChild(composer);
      convView.appendChild(box);
      document.body.appendChild(convView);
    })()`);

    try {
      await main.evaluate('globalThis.__GRAVITYBOX_HUD_V1__?.reconcileMounts()', iso.executionContextId);
      await until(async () => await main.evaluate('!!document.querySelector("#__gravitybox_hud_host__")'));

      // 1. Default capsule mode: external sibling after composer
      const capsuleState = await main.evaluate(`(() => {
        const composer = document.getElementById('hud-modes-composer');
        const host = document.getElementById('__gravitybox_hud_host__');
        return {
          layout: host.getAttribute('data-hud-layout'),
          isSiblingAfter: composer.nextElementSibling === host,
        };
      })()`);
      assert.equal(capsuleState.layout, 'capsule');
      assert.equal(capsuleState.isSiblingAfter, true);

      // 2. Switch live to Embedded (Option 2) -> mounts inside toolbar whitespace before send button
      await main.evaluate('globalThis.__GRAVITYBOX_HUD_V1__?.setLayoutMode("embedded")', iso.executionContextId);
      const embeddedInfo = await main.evaluate(`(() => {
        const composer = document.getElementById('hud-modes-composer');
        const toolbar = document.getElementById('hud-modes-toolbar');
        const editor = document.getElementById('hud-modes-editor');
        const send = document.getElementById('hud-modes-send');
        const host = document.getElementById('__gravitybox_hud_host__');
        const dockSurface = host.shadowRoot.querySelector('.hud-dock-surface');
        const hR = host.getBoundingClientRect();
        const sR = send.getBoundingClientRect();
        const eR = editor.getBoundingClientRect();
        const tR = toolbar.getBoundingClientRect();
        const overlap = (a, b) => a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1;
        return {
          layout: host.getAttribute('data-hud-layout'),
          insideToolbar: host.parentElement === toolbar,
          beforeSend: host.nextElementSibling === send,
          dockBg: getComputedStyle(dockSurface).backgroundColor,
          sendWidth: Math.round(sR.width),
          overlapEditor: overlap(hR, eR),
          overlapSend: overlap(hR, sR),
          toolbarOverflow: toolbar.scrollWidth > toolbar.clientWidth + 2,
          composerContainsOnlyOneHost: composer.querySelectorAll('[data-gravitybox-hud="v2"]').length,
        };
      })()`);
      assert.equal(embeddedInfo.layout, 'embedded');
      assert.equal(embeddedInfo.insideToolbar, true);
      assert.equal(embeddedInfo.beforeSend, true);
      assert.equal(embeddedInfo.dockBg, 'rgba(0, 0, 0, 0)');
      assert.ok(embeddedInfo.sendWidth >= 30, `send button must not be squeezed, got ${embeddedInfo.sendWidth}`);
      assert.equal(embeddedInfo.overlapEditor, false);
      assert.equal(embeddedInfo.overlapSend, false);
      assert.equal(embeddedInfo.toolbarOverflow, false);
      assert.equal(embeddedInfo.composerContainsOnlyOneHost, 1);

      // 2b. Repeated reconciles & multiline typing height growth must keep embedded stable (no shrink/collapse spiral)
      await main.evaluate(`(() => {
        const editor = document.getElementById('hud-modes-editor');
        editor.style.minHeight = '72px';
        editor.textContent = 'Line 1\\nLine 2\\nLine 3';
      })()`);
      for (let i = 0; i < 4; i++) {
        await main.evaluate('globalThis.__GRAVITYBOX_HUD_V1__?.reconcileMounts()', iso.executionContextId);
      }
      const afterMultiReconcile = await main.evaluate(`(() => {
        const toolbar = document.getElementById('hud-modes-toolbar');
        const host = document.getElementById('__gravitybox_hud_host__');
        const container = host.shadowRoot.querySelector('.hud-container');
        return {
          layout: host.getAttribute('data-hud-layout'),
          insideToolbar: host.parentElement === toolbar,
          isMicro: container.classList.contains('is-micro-compact'),
        };
      })()`);
      assert.equal(afterMultiReconcile.layout, 'embedded');
      assert.equal(afterMultiReconcile.insideToolbar, true);
      assert.equal(
        afterMultiReconcile.isMicro,
        false,
        'repeated reconciles must not spiral embedded HUD into micro-compact',
      );

      // 3. Verify clicking HUD capsule opens popover WITHOUT stealing focus from composer editor,
      //    and typing + Enter + Send button click all continue working normally.
      const interactionInfo = await main.evaluate(`(() => {
        const editor = document.getElementById('hud-modes-editor');
        const send = document.getElementById('hud-modes-send');
        const host = document.getElementById('__gravitybox_hud_host__');
        const cap = host.shadowRoot.querySelector('[data-capsule-id="session"]');
        editor.focus();
        const focusedBefore = document.activeElement === editor;
        cap.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
        cap.click();
        const focusedAfterHudClick = document.activeElement === editor;
        const popEl = host.shadowRoot.querySelector('#hud-popover-session');
        const popVisible = Boolean(popEl && !popEl.hidden && popEl.classList.contains('is-visible'));
        editor.textContent = 'Hello Embedded HUD';
        editor.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
        send.click();
        return { focusedBefore, focusedAfterHudClick, popVisible, sent: window.__gbModesSent };
      })()`);
      assert.equal(interactionInfo.focusedBefore, true);
      assert.equal(interactionInfo.focusedAfterHudClick, true);
      assert.equal(interactionInfo.popVisible, true);
      assert.equal(interactionInfo.sent.length, 2);
      assert.equal(interactionInfo.sent[0].via, 'enter');
      assert.equal(interactionInfo.sent[1].via, 'click');
      assert.equal(interactionInfo.sent[0].text, 'Hello Embedded HUD');

      // 4. Narrow window / composer width -> automatic fallback Embedded -> Docked!
      await main.evaluate(`(() => {
        const convView = document.getElementById('hud-modes-e2e');
        convView.style.width = '320px';
      })()`);
      await main.evaluate('globalThis.__GRAVITYBOX_HUD_V1__?.reconcileMounts()', iso.executionContextId);
      const fallbackInfo = await main.evaluate(`(() => {
        const composer = document.getElementById('hud-modes-composer');
        const host = document.getElementById('__gravitybox_hud_host__');
        const cR = composer.getBoundingClientRect();
        const hR = host.getBoundingClientRect();
        return {
          layout: host.getAttribute('data-hud-layout'),
          isSiblingAfter: composer.nextElementSibling === host,
          belowComposer: hR.top >= cR.bottom - 1,
        };
      })()`);
      assert.equal(fallbackInfo.layout, 'docked');
      assert.equal(fallbackInfo.isSiblingAfter, true);
      assert.equal(fallbackInfo.belowComposer, true);

      const managerFallbackState = await main.evaluate(
        'globalThis.__GRAVITYBOX_HUD_V1__?.manager?.state?.()',
        iso.executionContextId,
      );
      assert.equal(managerFallbackState.layoutMode, 'embedded');
      assert.equal(managerFallbackState.layouts[0].effectiveLayoutMode, 'docked');
      assert.ok(managerFallbackState.layouts[0].fallbackReason);

      // 5. Widen back -> promotes smoothly back to Embedded
      await main.evaluate(`(() => {
        document.getElementById('hud-modes-e2e').style.width = '640px';
      })()`);
      await main.evaluate('globalThis.__GRAVITYBOX_HUD_V1__?.reconcileMounts()', iso.executionContextId);
      const promotedLayout = await main.evaluate(
        'document.getElementById("__gravitybox_hud_host__")?.getAttribute("data-hud-layout")',
      );
      assert.equal(promotedLayout, 'embedded');

      // 6. Explicit Docked mode stays strictly outside composer even when wide
      await main.evaluate('globalThis.__GRAVITYBOX_HUD_V1__?.setLayoutMode("docked")', iso.executionContextId);
      const dockedExplicit = await main.evaluate(`(() => {
        const composer = document.getElementById('hud-modes-composer');
        const host = document.getElementById('__gravitybox_hud_host__');
        return {
          layout: host.getAttribute('data-hud-layout'),
          isSiblingAfter: composer.nextElementSibling === host,
        };
      })()`);
      assert.equal(dockedExplicit.layout, 'docked');
      assert.equal(dockedExplicit.isSiblingAfter, true);

      // Restore capsule default for subsequent checks
      await main.evaluate('globalThis.__GRAVITYBOX_HUD_V1__?.setLayoutMode("capsule")', iso.executionContextId);
    } finally {
      await main
        .evaluate('globalThis.__GRAVITYBOX_HUD_V1__?.setLayoutMode("capsule")', iso.executionContextId)
        .catch(() => {});
      await main.evaluate('document.getElementById("hud-modes-e2e")?.remove()').catch(() => {});
      await main
        .evaluate('globalThis.__GRAVITYBOX_HUD_V1__?.reconcileMounts()', iso.executionContextId)
        .catch(() => {});
    }
  });
}
