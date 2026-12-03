/* GitHub Pages edition: all content stays in this browser's localStorage. */
window.TEXTBOARD_PAGES_MODE = true;

(() => {
  const KEY = "textboard.pages.data.v1";
  const FORMAT = "quick-reply-data-package";
  const VERSION = 3;
  const CATEGORIES = new Set(["whatsapp", "instagram", "wechat", "professional", "common"]);
  const CATEGORY_ORDER = ["whatsapp", "instagram", "wechat", "professional", "common"];
  const LANGUAGES = new Set([
    "英语", "俄语", "标准阿拉伯语", "法语", "伊朗波斯语", "阿富汗达里语", "西班牙语", "葡萄牙语", "土耳其语",
    "斯瓦希里语", "印度尼西亚语", "泰语", "越南语", "乌尔都语", "蒙古语", "缅甸语", "高棉语", "老挝语",
    "格鲁吉亚语", "孟加拉语", "日语", "印地语", "德语", "韩语/朝鲜", "韩语/韩国", "波兰语", "罗马尼亚语",
    "捷克语", "匈牙利语", "塞尔维亚语"
  ]);

  const stamp = () => new Date().toISOString();
  const fail = message => { throw new Error(message); };
  const read = () => {
    try {
      const data = JSON.parse(localStorage.getItem(KEY) || "null");
      if (data && Array.isArray(data.groups)) return data;
      return { groups: [], nextGroupId: 1, nextVariantId: 1 };
    } catch (_) {
      fail("本机浏览器数据无法读取；请先导出备份，避免覆盖现有数据。");
    }
  };
  const write = data => {
    try { localStorage.setItem(KEY, JSON.stringify(data)); }
    catch (_) { fail("浏览器存储空间不足，未能保存。请先导出数据包并清理空间。"); }
  };
  const bodyOf = options => {
    if (!options.body) return {};
    return typeof options.body === "string" ? JSON.parse(options.body) : options.body;
  };
  const activeGroups = data => data.groups.filter(group => !group.deleted_at);
  const activeVariants = group => group.variants.filter(variant => !variant.deleted_at);
  const groupOut = group => ({ ...group, variants: activeVariants(group).sort((a, b) => a.position - b.position || a.id - b.id) });
  const findGroup = (data, id) => data.groups.find(group => group.id === Number(id));
  const findVariant = (data, id) => {
    for (const group of data.groups) {
      const variant = group.variants.find(item => item.id === Number(id));
      if (variant) return { group, variant };
    }
    return null;
  };
  const maxPosition = (rows, predicate) => rows.filter(predicate).reduce((max, row) => Math.max(max, row.position ?? -1), -1) + 1;
  const validateTranslations = translations => {
    if (!translations || typeof translations !== "object" || Array.isArray(translations) ||
        Object.entries(translations).some(([language, text]) => !LANGUAGES.has(language) || typeof text !== "string")) {
      fail("数据包中包含不支持的语言或无效译文");
    }
  };

  async function localApi(path, options = {}) {
    const method = (options.method || "GET").toUpperCase();
    const url = new URL(path, location.href);
    const parts = url.pathname.split("/").filter(Boolean);
    const data = read();
    const body = bodyOf(options);
    let result;

    if (method === "GET" && parts[0] === "groups") {
      const category = url.searchParams.get("category");
      const query = (url.searchParams.get("q") || "").trim().toLocaleLowerCase();
      let groups = activeGroups(data);
      if (category && category !== "all") groups = groups.filter(group => group.category === category);
      groups = groups.map(groupOut);
      if (category === "all") groups.sort((a, b) => CATEGORY_ORDER.indexOf(a.category) - CATEGORY_ORDER.indexOf(b.category) || a.position - b.position || a.id - b.id);
      else groups.sort((a, b) => a.position - b.position || a.id - b.id);
      if (query) groups = groups.filter(group => group.title.toLocaleLowerCase().includes(query) || group.variants.some(variant =>
        (variant.label || "").toLocaleLowerCase().includes(query) || variant.chinese_text.toLocaleLowerCase().includes(query) ||
        Object.values(variant.translations || {}).some(text => text.toLocaleLowerCase().includes(query))));
      return groups;
    }

    if (method === "GET" && parts[0] === "stats") {
      const groups = activeGroups(data);
      return { groups: groups.length, variants: groups.reduce((sum, group) => sum + activeVariants(group).length, 0) };
    }

    if (parts[0] === "backup" && parts[1] === "export" && method === "GET") {
      return { format: FORMAT, version: VERSION, exported_at: stamp(), groups: data.groups };
    }

    if (parts[0] === "backup" && parts[1] === "import" && method === "POST") {
      const pack = body;
      if (pack.format !== FORMAT || ![1, 2, VERSION].includes(pack.version) || !Array.isArray(pack.groups)) fail("数据包格式或版本不兼容");
      const ids = new Set(), variantIds = new Set();
      for (const group of pack.groups) {
        if (!group || !Number.isInteger(group.id) || group.id < 1 || ids.has(group.id)) fail("数据包中有无效或重复抬头编号");
        ids.add(group.id);
        if (!CATEGORIES.has(group.category) || typeof group.title !== "string" || !group.title.trim()) fail("数据包中有无效抬头信息");
        if (!Array.isArray(group.variants)) fail("数据包中有无效词条列表");
        for (const variant of group.variants) {
          if (!variant || !Number.isInteger(variant.id) || variant.id < 1 || variantIds.has(variant.id)) fail("数据包中有无效或重复词条编号");
          variantIds.add(variant.id);
          if (typeof variant.chinese_text !== "string" || !variant.chinese_text.trim()) fail("数据包中有空白中文词条");
          validateTranslations(variant.translations || {});
        }
      }
      data.groups = pack.groups.map(group => ({
        id: group.id, category: group.category, title: group.title.trim(), position: group.position || 0,
        created_at: group.created_at || stamp(), updated_at: group.updated_at || stamp(), deleted_at: group.deleted_at || null,
        variants: group.variants.map((variant, index) => ({
          id: variant.id, group_id: group.id, label: variant.label || "", chinese_text: variant.chinese_text.trim(),
          translations: variant.translations || {}, position: variant.position ?? index,
          created_at: variant.created_at || stamp(), updated_at: variant.updated_at || stamp(), deleted_at: variant.deleted_at || null
        }))
      }));
      data.nextGroupId = Math.max(0, ...data.groups.map(group => group.id)) + 1;
      data.nextVariantId = Math.max(0, ...data.groups.flatMap(group => group.variants.map(variant => variant.id))) + 1;
      write(data);
      return { imported_groups: data.groups.length, imported_variants: data.groups.reduce((sum, group) => sum + group.variants.length, 0), automatic_backup: null };
    }

    if (method === "GET" && parts[0] === "trash") {
      const groups = data.groups.filter(group => group.deleted_at).sort((a, b) => b.deleted_at.localeCompare(a.deleted_at) || b.id - a.id)
        .map(group => ({ ...group, variant_count: group.variants.length }));
      const variants = data.groups.filter(group => !group.deleted_at).flatMap(group => group.variants.filter(variant => variant.deleted_at)
        .map(variant => ({ id: variant.id, group_id: group.id, label: variant.label, chinese_text: variant.chinese_text,
          deleted_at: variant.deleted_at, group_title: group.title, category: group.category })))
        .sort((a, b) => b.deleted_at.localeCompare(a.deleted_at) || b.id - a.id);
      return { groups, variants };
    }

    if (parts[0] === "categories" && parts[2] === "groups" && parts[3] === "order" && method === "PUT") {
      const category = parts[1], ids = body.ids || [];
      const groups = activeGroups(data).filter(group => group.category === category);
      if (ids.length !== groups.length || new Set(ids).size !== ids.length || ids.some(id => !groups.some(group => group.id === id))) fail("排序列表与当前抬头不一致，请刷新后重试");
      ids.forEach((id, position) => { findGroup(data, id).position = position; });
      write(data); return { ordered: true };
    }

    if (parts[0] === "groups" && parts.length === 1 && method === "POST") {
      if (!CATEGORIES.has(body.category) || !body.title?.trim()) fail("请填写有效的抬头信息");
      const id = data.nextGroupId || 1, now = stamp();
      const group = { id, category: body.category, title: body.title.trim(), position: maxPosition(data.groups, item => item.category === body.category), created_at: now, updated_at: now, deleted_at: null, variants: [] };
      data.groups.push(group); data.nextGroupId = id + 1; write(data); return groupOut(group);
    }

    if (parts[0] === "groups" && parts.length === 2 && method === "PUT") {
      const group = findGroup(data, parts[1]);
      if (!group || group.deleted_at) fail("找不到这个抬头");
      if (!CATEGORIES.has(body.category) || !body.title?.trim()) fail("请填写有效的抬头信息");
      if (group.category !== body.category) group.position = maxPosition(data.groups, item => item.category === body.category && !item.deleted_at);
      group.category = body.category; group.title = body.title.trim(); group.updated_at = stamp(); write(data); return groupOut(group);
    }

    if (parts[0] === "groups" && parts.length === 2 && method === "DELETE") {
      const group = findGroup(data, parts[1]); if (!group || group.deleted_at) fail("找不到这个抬头");
      group.deleted_at = stamp(); group.updated_at = group.deleted_at; write(data); return { deleted: true };
    }

    if (parts[0] === "groups" && parts[2] === "variants" && parts.length === 3 && method === "POST") {
      const group = findGroup(data, parts[1]); if (!group || group.deleted_at) fail("找不到这个抬头");
      if (!body.chinese_text?.trim()) fail("中文内容不能为空"); validateTranslations(body.translations || {});
      const id = data.nextVariantId || 1, now = stamp();
      const variant = { id, group_id: group.id, label: (body.label || "").trim(), chinese_text: body.chinese_text.trim(), translations: body.translations || {}, position: maxPosition(group.variants, () => true), created_at: now, updated_at: now, deleted_at: null };
      group.variants.push(variant); group.updated_at = now; data.nextVariantId = id + 1; write(data); return variant;
    }

    if (parts[0] === "groups" && parts[2] === "variants" && parts[3] === "order" && method === "PUT") {
      const group = findGroup(data, parts[1]), ids = body.ids || [];
      if (!group || group.deleted_at) fail("找不到这个抬头");
      const variants = activeVariants(group);
      if (ids.length !== variants.length || new Set(ids).size !== ids.length || ids.some(id => !variants.some(variant => variant.id === id))) fail("排序列表与当前词条不一致，请刷新后重试");
      ids.forEach((id, position) => { group.variants.find(variant => variant.id === id).position = position; });
      group.updated_at = stamp(); write(data); return { ordered: true };
    }

    if (parts[0] === "variants" && parts.length === 2 && method === "PUT") {
      const found = findVariant(data, parts[1]); if (!found) fail("找不到这条回复");
      if (!body.chinese_text?.trim()) fail("中文内容不能为空"); validateTranslations(body.translations || {});
      found.variant.label = (body.label || "").trim(); found.variant.chinese_text = body.chinese_text.trim();
      found.variant.translations = body.translations || {}; found.variant.updated_at = stamp(); found.group.updated_at = found.variant.updated_at;
      write(data); return found.variant;
    }

    if (parts[0] === "variants" && parts.length === 2 && method === "DELETE") {
      const found = findVariant(data, parts[1]); if (!found || found.variant.deleted_at || found.group.deleted_at) fail("找不到这条回复");
      found.variant.deleted_at = stamp(); found.group.updated_at = found.variant.deleted_at; write(data); return { deleted: true };
    }

    if (parts[0] === "trash" && parts[1] === "groups" && parts.length === 4 && parts[3] === "restore" && method === "POST") {
      const group = findGroup(data, parts[2]); if (!group || !group.deleted_at) fail("回收站里找不到这个抬头");
      group.deleted_at = null; group.updated_at = stamp(); group.position = maxPosition(data.groups, item => item.category === group.category && !item.deleted_at);
      write(data); return { restored: true };
    }

    if (parts[0] === "trash" && parts[1] === "groups" && parts.length === 3 && method === "DELETE") {
      const index = data.groups.findIndex(group => group.id === Number(parts[2]) && group.deleted_at);
      if (index < 0) fail("回收站里找不到这个抬头"); data.groups.splice(index, 1); write(data); return { deleted: true };
    }

    if (parts[0] === "trash" && parts[1] === "variants" && parts.length === 4 && parts[3] === "restore" && method === "POST") {
      const found = findVariant(data, parts[2]); if (!found || !found.variant.deleted_at || found.group.deleted_at) fail("无法恢复这条回复；请先恢复所属抬头");
      found.variant.deleted_at = null; found.variant.updated_at = stamp();
      found.variant.position = maxPosition(found.group.variants, item => !item.deleted_at); write(data); return { restored: true };
    }

    if (parts[0] === "trash" && parts[1] === "variants" && parts.length === 3 && method === "DELETE") {
      const found = findVariant(data, parts[2]); if (!found || !found.variant.deleted_at) fail("回收站里找不到这条回复");
      found.group.variants = found.group.variants.filter(variant => variant.id !== found.variant.id); write(data); return { deleted: true };
    }

    fail(`Pages 本地数据功能尚未支持：${method} ${path}`);
  }

  window.textboardLocalApi = localApi;
})();
