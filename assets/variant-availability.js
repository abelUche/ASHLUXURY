/**
 * Targeted fix for variant availability layout issues
 * This script focuses on precise DOM manipulation for Stiletto theme
 */
(function() {
  document.addEventListener('DOMContentLoaded', function() {
    // Function to fix variant availability display
    function fixVariantAvailability() {
      // Target product forms
      const productForms = document.querySelectorAll('[data-product-form]');
      
      productForms.forEach(form => {
        const variantSelect = form.querySelector('[name="id"]');
        const container = form.closest('.product, .product__top, .product-section');
        
        if (!variantSelect || !container) return;
        
        // Find the exact elements we need
        const quantitySelector = container.querySelector('.product-form__quantity-wrapper, .quantity-selector');
        const addToCartButton = container.querySelector('[data-add-to-cart]');
        const buttonContainer = addToCartButton ? addToCartButton.parentElement : null;
        
        // Create availability element with proper styling
        let availabilityEl = container.querySelector('[data-variant-availability]');
        
        if (!availabilityEl) {
          availabilityEl = document.createElement('div');
          availabilityEl.classList.add('variant-availability');
          availabilityEl.setAttribute('data-variant-availability', '');
          availabilityEl.style.cssText = 'margin: 10px 0; width: 100%; display: block; font-weight: 500; font-size: 0.9em;';
          
          // INSERT BEFORE THE BUTTON CONTAINER INSTEAD OF INSIDE IT
          if (buttonContainer && buttonContainer.parentElement) {
            buttonContainer.parentElement.insertBefore(availabilityEl, buttonContainer);
          } else if (quantitySelector && quantitySelector.parentElement) {
            // Alternative placement after quantity selector
            quantitySelector.parentElement.insertBefore(availabilityEl, quantitySelector.nextSibling);
          }
        }
        
        // Force proper layout for button container
        if (buttonContainer) {
          // Make sure button container takes full width and has block display
          buttonContainer.style.cssText = 'width: 100%; display: block;';
        }
        
        // Get product data
        let productData;
        try {
          const scriptTag = container.querySelector('script[type="application/json"][data-product-json]') || 
                           document.querySelector('script[type="application/json"][data-product-json]');
          if (scriptTag) {
            productData = JSON.parse(scriptTag.textContent);
          }
        } catch (e) {
          console.error('Error parsing product JSON:', e);
          return;
        }
        
        if (!productData) return;
        
        // Cache elements
        const addToCartBtn = container.querySelector('[data-add-to-cart]');
        const buyItNowBtn = container.querySelector('.shopify-payment-button');
        
        // Cache variant data for faster lookups
        const variantMap = {};
        productData.variants.forEach(variant => {
          variantMap[variant.id] = variant;
        });
        
        // Update availability on variant change
        const updateAvailabilityForVariant = (variantId) => {
          if (!variantId) {
            setUnavailable();
            return;
          }
          
          const variant = variantMap[variantId];
          
          if (!variant) {
            setUnavailable();
            return;
          }
          
          if (variant.available) {
            if (variant.inventory_management === 'shopify') {
              if (variant.inventory_quantity <= 0 && variant.inventory_policy === 'continue') {
                setLimited('Available for pre-order');
              } else if (variant.inventory_quantity <= 5 && variant.inventory_quantity > 0) {
                setLimited('Only ' + variant.inventory_quantity + ' left');
              } else {
                setAvailable();
              }
            } else {
              setAvailable();
            }
          } else {
            setSoldOut();
          }
        };
        
        // Helper functions to update UI
        const setAvailable = () => {
          availabilityEl.textContent = 'In stock';
          availabilityEl.style.color = '#4caf50';
          
          if (addToCartBtn) {
            addToCartBtn.disabled = false;
            addToCartBtn.textContent = addToCartBtn.dataset.langAvailable || 'Add to cart';
          }
          
          if (buyItNowBtn) {
            buyItNowBtn.style.display = '';
          }
        };
        
        const setLimited = (text) => {
          availabilityEl.textContent = text;
          availabilityEl.style.color = '#ff9800';
          
          if (addToCartBtn) {
            addToCartBtn.disabled = false;
            addToCartBtn.textContent = addToCartBtn.dataset.langAvailable || 'Add to cart';
          }
          
          if (buyItNowBtn) {
            buyItNowBtn.style.display = '';
          }
        };
        
        const setUnavailable = () => {
          availabilityEl.textContent = 'Unavailable';
          availabilityEl.style.color = '#f44336';
          
          if (addToCartBtn) {
            addToCartBtn.disabled = true;
            addToCartBtn.textContent = addToCartBtn.dataset.langUnavailable || 'Unavailable';
          }
          
          if (buyItNowBtn) {
            buyItNowBtn.style.display = 'none';
          }
        };
        
        const setSoldOut = () => {
          availabilityEl.textContent = 'Sold out';
          availabilityEl.style.color = '#f44336';
          
          if (addToCartBtn) {
            addToCartBtn.disabled = true;
            addToCartBtn.textContent = addToCartBtn.dataset.langSoldOut || 'Sold out';
          }
          
          if (buyItNowBtn) {
            buyItNowBtn.style.display = 'none';
          }
        };
        
        // Initial update
        if (variantSelect.value) {
          updateAvailabilityForVariant(variantSelect.value);
        }
        
        // Listen for variant changes
        variantSelect.addEventListener('change', function() {
          updateAvailabilityForVariant(this.value);
        });
        
        // Also listen for custom events
        document.addEventListener('variant:change', function(e) {
          if (e.detail && e.detail.variant) {
            updateAvailabilityForVariant(e.detail.variant.id);
          }
        });
        
        // Handle option selectors
        const optionSelectors = container.querySelectorAll('[data-single-option-selector]');
        optionSelectors.forEach(selector => {
          selector.addEventListener('change', function() {
            setTimeout(() => {
              if (variantSelect.value) {
                updateAvailabilityForVariant(variantSelect.value);
              }
            }, 10);
          });
        });
      });
    }
    
    // Run on page load
    fixVariantAvailability();
    
    // Run again when sections are reloaded
    document.addEventListener('shopify:section:load', fixVariantAvailability);
  });
})();