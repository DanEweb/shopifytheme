class StickyProductGallery {
  constructor(container) {
    this.container = container;
    this.mediaGallery = container.querySelector('.product__media-gallery');
    this.detailsColumn = container.querySelector('.product__details');
    this.sentinel = document.createElement('div');
    this.sentinel.className = 'product-scroll-sentinel';

    if (!this.mediaGallery || !this.detailsColumn) return;

    this.detailsColumn.appendChild(this.sentinel);
    this.initObserver();
  }

  initObserver() {
    const observerOptions = {
      rootMargin: `-${this.getHeaderHeight()}px 0px 0px 0px`
    };

    this.observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        const isSticky = !entry.isIntersecting && entry.boundingClientRect.bottom < this.mediaGallery.offsetHeight;
        this.mediaGallery.classList.toggle('is-sticky', isSticky);

        if (this.mediaGallery.offsetHeight < this.detailsColumn.offsetHeight) {
           this.mediaGallery.classList.toggle('is-bottom-anchored', entry.isIntersecting && entry.boundingClientRect.top < 0);
        }
      });
    }, observerOptions);

    this.observer.observe(this.sentinel);
  }

  getHeaderHeight() {
    return document.documentElement.style.getPropertyValue('--header-desktop-sticky-height') || '80px';
  }

  destroy() {
    if (this.observer) {
      this.observer.disconnect();
    }
  }
}

document.addEventListener('shopify:section:load', (event) => {
  if (event.target.querySelector('[data-section-type="product"]')) {
    new StickyProductGallery(event.target.querySelector('.product__primary'));
  }
});

document.addEventListener('DOMContentLoaded', () => {
  const productPrimary = document.querySelector('.product__primary');
  if (productPrimary) {
    new StickyProductGallery(productPrimary);
  }
});