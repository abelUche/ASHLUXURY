/**
 * Mid Banner Component JavaScript - Debugged Version
 * Handles interactions, animations, and responsive behavior
 * NO HOVER EFFECTS
 */

class MidBanner {
  constructor(element) {
    this.element = element;
    this.container = element.querySelector('.mid-banner-container');
    this.sections = element.querySelectorAll('.mid-banner-section');
    this.buttons = element.querySelectorAll('.mid-banner-button');
    this.overlays = element.querySelectorAll('.mid-banner-overlay');
    
    this.init();
  }

  init() {
    this.setupEventListeners();
    this.setupIntersectionObserver();
    this.setupAccessibility();
    this.handleResize();
    
    // Setup resize listener
    window.addEventListener('resize', this.debounce(this.handleResize.bind(this), 250));
  }

  setupEventListeners() {
    // Button click tracking and analytics
    this.buttons.forEach((button, index) => {
      button.addEventListener('click', (e) => this.handleButtonClick(e, button, index));
      button.addEventListener('keydown', (e) => this.handleButtonKeydown(e, button));
    });

    // Touch events for mobile
    this.setupTouchEvents();
  }

  setupTouchEvents() {
    let touchStartY = 0;
    
    this.element.addEventListener('touchstart', (e) => {
      touchStartY = e.touches[0].clientY;
    }, { passive: true });

    this.element.addEventListener('touchmove', (e) => {
      // Prevent overscroll on mobile when swiping within banner
      const touchY = e.touches[0].clientY;
      const deltaY = touchY - touchStartY;
      
      if (Math.abs(deltaY) < 10) {
        e.preventDefault();
      }
    }, { passive: false });
  }

  setupIntersectionObserver() {
    // Animate banner when it comes into view
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          this.animateIn();
          observer.unobserve(entry.target);
        }
      });
    }, {
      threshold: 0.1,
      rootMargin: '50px'
    });

    observer.observe(this.element);
  }

  setupAccessibility() {
    // Add ARIA labels and roles
    this.container.setAttribute('role', 'banner');
    this.container.setAttribute('aria-label', 'Promotional banner');

    this.buttons.forEach((button, index) => {
      if (!button.getAttribute('aria-label')) {
        const buttonType = button.dataset.buttonType || 'button';
        button.setAttribute('aria-label', `${button.textContent.trim()} - ${buttonType} action`);
      }
    });

    // Add focus trap for keyboard navigation
    this.setupFocusTrap();
  }

  setupFocusTrap() {
    const focusableElements = this.element.querySelectorAll(
      'a[href], button, [tabindex]:not([tabindex="-1"])'
    );
    
    if (focusableElements.length === 0) return;

    const firstElement = focusableElements[0];
    const lastElement = focusableElements[focusableElements.length - 1];

    this.element.addEventListener('keydown', (e) => {
      if (e.key === 'Tab') {
        if (e.shiftKey && document.activeElement === firstElement) {
          e.preventDefault();
          lastElement.focus();
        } else if (!e.shiftKey && document.activeElement === lastElement) {
          e.preventDefault();
          firstElement.focus();
        }
      }
    });
  }

  handleButtonClick(event, button, index) {
    // Track analytics
    this.trackButtonClick(button, index);

    // Add simple click feedback (no visual effects)
    console.log(`Button clicked: ${button.textContent.trim()}`);
  }

  handleButtonKeydown(event, button) {
    // Handle Enter and Space key presses
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      button.click();
    }
  }

  trackButtonClick(button, index) {
    // Analytics tracking
    const data = {
      event: 'mid_banner_click',
      button_text: button.textContent.trim(),
      button_type: button.dataset.buttonType || 'unknown',
      button_index: index,
      section: button.closest('.mid-banner-section').classList.contains('top-section') ? 'top' : 'bottom',
      timestamp: new Date().toISOString()
    };

    // Send to analytics (Google Analytics, custom tracking, etc.)
    if (typeof gtag !== 'undefined') {
      gtag('event', 'click', {
        event_category: 'mid_banner',
        event_label: data.button_text,
        custom_parameters: data
      });
    }

    // Custom event for other tracking systems
    window.dispatchEvent(new CustomEvent('midBannerClick', { detail: data }));
  }

  animateIn() {
    // Simple fade-in animation for sections
    this.sections.forEach((section, index) => {
      section.style.opacity = '0';
      section.style.transition = 'opacity 0.6s ease';

      setTimeout(() => {
        section.style.opacity = '1';
      }, index * 200);
    });

    // Animate buttons with additional delay
    setTimeout(() => {
      this.buttons.forEach((button, index) => {
        button.style.opacity = '0';
        button.style.transition = 'opacity 0.4s ease';

        setTimeout(() => {
          button.style.opacity = '1';
        }, index * 100);
      });
    }, 400);
  }

  handleResize() {
    // Recalculate heights and positions on resize
    const isMobile = window.innerWidth <= 768;
    
    // Update container layout based on screen size
    if (isMobile && this.container.dataset.layout !== 'split') {
      this.container.style.flexDirection = 'column';
    } else if (!isMobile && this.container.dataset.layout !== 'split') {
      this.container.style.flexDirection = 'row';
    }

    // Adjust overlay opacity for mobile
    this.overlays.forEach(overlay => {
      if (isMobile) {
        overlay.style.opacity = '0.7';
      } else {
        overlay.style.opacity = '';
      }
    });
  }

  // Utility function for debouncing resize events
  debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
      const later = () => {
        clearTimeout(timeout);
        func(...args);
      };
      clearTimeout(timeout);
      timeout = setTimeout(later, wait);
    };
  }

  // Public method to update banner content dynamically
  updateContent(sectionType, content) {
    const section = sectionType === 'top' 
      ? this.element.querySelector('.top-section')
      : this.element.querySelector('.bottom-section');
    
    if (!section) return;

    const headline = section.querySelector('.mid-banner-headline');
    const subtext = section.querySelector('.mid-banner-subtext');
    const buttons = section.querySelectorAll('.mid-banner-button');

    if (content.headline && headline) {
      headline.textContent = content.headline;
    }

    if (content.subtext && subtext) {
      subtext.textContent = content.subtext;
    }

    if (content.buttons && buttons.length > 0) {
      content.buttons.forEach((buttonData, index) => {
        if (buttons[index] && buttonData.text) {
          buttons[index].textContent = buttonData.text;
          if (buttonData.url) {
            buttons[index].href = buttonData.url;
          }
        }
      });
    }
  }

  // Public method to destroy the component
  destroy() {
    window.removeEventListener('resize', this.handleResize);
    this.buttons.forEach(button => {
      button.removeEventListener('click', this.handleButtonClick);
      button.removeEventListener('keydown', this.handleButtonKeydown);
    });
  }
}

// Auto-initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  const bannerElements = document.querySelectorAll('.mid-banner-wrapper');
  
  bannerElements.forEach(element => {
    new MidBanner(element);
  });
});

// Export for module systems
if (typeof module !== 'undefined' && module.exports) {
  module.exports = MidBanner;
}observe(entry.target);
        }
      });
    }, {
      threshold: 0.1,
      rootMargin: '50px'
    });

    observer.observe(this.element);
  }

 