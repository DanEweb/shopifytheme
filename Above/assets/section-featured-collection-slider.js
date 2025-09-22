// 이 스크립트는 featured-collection-slider 섹션의 탭 메뉴에
// 터치-드래그 스크롤과 클릭 시 중앙 정렬 기능을 추가합니다.
document.addEventListener('DOMContentLoaded', function() {
  const sectionId = document.querySelector('.featured-collections-slider-wrap')?.dataset.sectionId;
  if (!sectionId) return;
  
  const slider = document.querySelector(`#shopify-section-${sectionId} .featured-collection-slider__navigation-list`);
  if (!slider) return;

  // --- 1. 터치 & 드래그 스크롤 기능 ---
  let isDown = false;
  let startX;
  let scrollLeft;

  const startDrag = (e) => {
    isDown = true;
    slider.classList.add('active');
    startX = (e.pageX || e.touches[0].pageX) - slider.offsetLeft;
    scrollLeft = slider.scrollLeft;
  };

  const stopDrag = () => {
    isDown = false;
    slider.classList.remove('active');
  };

  const moveDrag = (e) => {
    if (!isDown) return;
    e.preventDefault();
    const x = (e.pageX || e.touches[0].pageX) - slider.offsetLeft;
    const walk = (x - startX) * 2;
    slider.scrollLeft = scrollLeft - walk;
  };
  
  slider.addEventListener('mousedown', startDrag);
  slider.addEventListener('touchstart', startDrag, { passive: true });
  slider.addEventListener('mouseleave', stopDrag);
  slider.addEventListener('mouseup', stopDrag);
  slider.addEventListener('touchend', stopDrag);
  slider.addEventListener('mousemove', moveDrag);
  slider.addEventListener('touchmove', moveDrag, { passive: false });

  // --- 2. 클릭 시 중앙 정렬 기능 ---
  const navItems = slider.querySelectorAll('.featured-collection-slider__navigation-list-item');
  navItems.forEach(item => {
    item.addEventListener('click', function() {
      const container = slider;
      const containerWidth = container.offsetWidth;
      const elementWidth = this.offsetWidth;
      const elementLeft = this.offsetLeft;
      
      const scrollToPosition = elementLeft + (elementWidth / 2) - (containerWidth / 2);

      container.scrollTo({
        left: scrollToPosition,
        behavior: 'smooth'
      });
    });
  });
});