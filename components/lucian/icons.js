// Lucian Icons 는 customElements 로 등록되므로 브라우저에서만 불러온다.
// 아이콘 추가: lucian-icons 스킬로 `get <이름> --out ./vendor/lucian-icons` 후 여기에 한 줄 추가.
export const loadIcons = () =>
  Promise.all([
    import('../../vendor/lucian-icons/search.js'),
    import('../../vendor/lucian-icons/receipt.js'),
    import('../../vendor/lucian-icons/building.js'),
    import('../../vendor/lucian-icons/verified.js'),
    import('../../vendor/lucian-icons/badge.js'),
    import('../../vendor/lucian-icons/copy.js'),
  ]);
