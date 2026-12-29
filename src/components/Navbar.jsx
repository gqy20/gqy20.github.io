import { msg } from '../i18n/common.js'
import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import { FaBars, FaTimes } from 'react-icons/fa'
import './Navbar.css'

const Navbar = () => {
  const [isScrolled, setIsScrolled] = useState(false)
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [currentPath, setCurrentPath] = useState('/')

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 24)
    }

    handleScroll()
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  useEffect(() => {
    const handleHashChange = () => {
      const path = window.location.hash.replace('#', '') || '/'
      setCurrentPath(path)
      setIsMobileMenuOpen(false)
    }

    handleHashChange()
    window.addEventListener('hashchange', handleHashChange)
    return () => window.removeEventListener('hashchange', handleHashChange)
  }, [])

  const navItems = [
    { name: msg('home'), href: '#/' },
    { name: msg('journey'), href: '#/journey' },
    { name: msg('projects'), href: '#/projects' },
    { name: msg('blog'), href: '#/blog' }
  ]

  return (
    <motion.nav
      className={`navbar ${isScrolled ? 'scrolled' : ''}`}
      initial={{ y: -16, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.28 }}
    >
      <div className="navbar-container">
        <motion.a
          href="#/"
          className="navbar-logo"
          whileTap={{ scale: 0.96 }}
        >
          QY
        </motion.a>

        <div className="navbar-menu">
          {navItems.map((item, index) => {
            const isActive = item.href.replace('#', '') === currentPath ||
                           (currentPath === '/' && item.href === '#/')
            return (
              <motion.a
                key={item.name}
                href={item.href}
                className={`navbar-link ${isActive ? 'active' : ''}`}
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                whileTap={{ scale: 0.98 }}
              >
                <span className="nav-text">{item.name}</span>
              </motion.a>
            )
          })}
        </div>

        <div className="navbar-controls">
          <motion.button
            className="mobile-menu-toggle"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            aria-label={isMobileMenuOpen ? msg('closeMenu') : msg('openMenu')}
            whileTap={{ scale: 0.94 }}
          >
            {isMobileMenuOpen ? <FaTimes /> : <FaBars />}
          </motion.button>
        </div>
      </div>

      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div
            className="mobile-menu"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.3 }}
          >
            {navItems.map((item) => (
              <motion.a
                key={item.name}
                href={item.href}
                className="mobile-menu-link"
                onClick={() => setIsMobileMenuOpen(false)}
                whileTap={{ scale: 0.98 }}
              >
                {item.name}
              </motion.a>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.nav>
  )
}

export default Navbar
