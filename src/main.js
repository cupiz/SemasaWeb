import './style.css';
import { SanctuaryScene } from './scene.js';

// 1. Initialize the 3D Sanctuary Scene
const sanctuary = new SanctuaryScene();

  // 2. DOM Elements
  const sections = document.querySelectorAll('.scroll-section');
  const navLinks = document.querySelectorAll('#top-nav .nav-link');
  const journeySteps = document.querySelectorAll('.journey-step');
  const btnBegin = document.getElementById('btn-begin');
  
  // Audio Elements
  const audioToggle = document.getElementById('audio-toggle');
  const ambientAudio = document.getElementById('ambient-audio');
  const equalizer = document.getElementById('equalizer-bars');
  
  // Hotspot Modal Elements
  const modal = document.getElementById('hotspot-modal');
  const modalClose = document.getElementById('modal-close');
  const modalBackdrop = document.getElementById('modal-backdrop');

  // 3. Page Height & Scroll Configurations
  // We want to force the page scroll height to be exactly matching the number of sections.
  // 6 sections * 100vh = 600vh total height
  const numSections = sections.length;
  document.body.style.height = `${numSections * 100}vh`;

  // 4. Update Scroll Progress to Three.js
  const handleScroll = () => {
    const scrollY = window.scrollY;
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    
    // Calculate 0.0 - 1.0 progress
    const scrollFraction = maxScroll > 0 ? scrollY / maxScroll : 0;
    sanctuary.updateScrollProgress(scrollFraction);

    // Determine current section index (0 to 5)
    // We use a small threshold (0.5 of viewport height) to snap the active state
    const currentSectionIndex = Math.max(0, Math.min(
      Math.floor((scrollY + window.innerHeight * 0.5) / window.innerHeight),
      numSections - 1
    ));

    // Sync Active Classes on Sections (Text Fade In/Out)
    sections.forEach((section, index) => {
      if (index === currentSectionIndex) {
        section.classList.add('active');
      } else {
        section.classList.remove('active');
      }
    });

    // Sync Active Classes on Top Nav & Side Indicators
    navLinks.forEach((link, index) => {
      if (index === currentSectionIndex) {
        link.classList.add('active');
      } else {
        link.classList.remove('active');
      }
    });

    journeySteps.forEach((step, index) => {
      if (index === currentSectionIndex) {
        step.classList.add('active');
      } else {
        step.classList.remove('active');
      }
    });
  };

  window.addEventListener('scroll', handleScroll, { passive: true });
  // Call once to initialize state
  handleScroll();

  // 5. Scroll navigation click handlers (Smooth Scroll to section checkpoints)
  const scrollToSection = (index) => {
    const targetY = index * window.innerHeight;
    
    // Close modal if open when navigating
    sanctuary.closeHotspotModal();
    
    window.scrollTo({
      top: targetY,
      behavior: 'smooth'
    });
  };

  // Top Nav links clicks
  navLinks.forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const index = parseInt(link.getAttribute('data-index'));
      scrollToSection(index);
    });
  });

  // Side timeline step clicks
  journeySteps.forEach(step => {
    step.addEventListener('click', () => {
      const index = parseInt(step.getAttribute('data-index'));
      scrollToSection(index);
    });
  });

  // Begin journey button
  if (btnBegin) {
    btnBegin.addEventListener('click', () => {
      scrollToSection(1); // Scroll to Section 2: Pavilion
    });
  }

  // 6. Ambient Audio Controller
  let isAudioPlaying = false;
  
  // Audio volume configuration
  ambientAudio.volume = 0.45;

  const toggleAudio = () => {
    if (isAudioPlaying) {
      ambientAudio.pause();
      equalizer.classList.add('paused');
      equalizer.classList.remove('playing');
      isAudioPlaying = false;
    } else {
      ambientAudio.play().then(() => {
        equalizer.classList.add('playing');
        equalizer.classList.remove('paused');
        isAudioPlaying = true;
      }).catch(err => {
        console.warn('Audio play blocked by browser. User interaction required.', err);
      });
    }
  };

  audioToggle.addEventListener('click', toggleAudio);

  // 7. Hotspot Modals Closes
  const closeModal = () => {
    sanctuary.closeHotspotModal();
  };

  modalClose.addEventListener('click', closeModal);
  modalBackdrop.addEventListener('click', closeModal);
  
  // Close modal on Escape key
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeModal();
    }
  });

  // 8. Form Validation & Success Display
  const bookingForm = document.getElementById('booking-form');
  const bookingFormWrapper = document.getElementById('booking-form-wrapper');
  const bookingSuccess = document.getElementById('booking-success');
  const btnSuccessClose = document.getElementById('btn-success-close');

  if (bookingForm && bookingFormWrapper && bookingSuccess) {
    bookingForm.addEventListener('submit', (e) => {
      e.preventDefault();

      // Gather input data
      const spaceSelect = document.getElementById('sanctuary-type');
      const guestsSelect = document.getElementById('guests');
      const arrivalInput = document.getElementById('arrival');
      const departureInput = document.getElementById('departure');

      const spaceName = spaceSelect.options[spaceSelect.selectedIndex].text;
      const guestsText = guestsSelect.options[guestsSelect.selectedIndex].text;
      
      // Format dates for display
      const formatDate = (dateString) => {
        if (!dateString) return '-';
        try {
          const date = new Date(dateString);
          return date.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric'
          });
        } catch (err) {
          return dateString;
        }
      };

      // Populate success card details
      document.getElementById('summary-space').textContent = spaceName;
      document.getElementById('summary-guests').textContent = guestsText;
      document.getElementById('summary-arrival').textContent = formatDate(arrivalInput.value);
      document.getElementById('summary-departure').textContent = formatDate(departureInput.value);

      // Transition elements
      bookingFormWrapper.style.display = 'none';
      bookingSuccess.style.display = 'flex';
    });

    if (btnSuccessClose) {
      btnSuccessClose.addEventListener('click', () => {
        // Reset form and UI
        bookingForm.reset();
        bookingSuccess.style.display = 'none';
        bookingFormWrapper.style.display = 'block';

        // Scroll back to entrance (Section 1)
        scrollToSection(0);
      });
    }
  }
