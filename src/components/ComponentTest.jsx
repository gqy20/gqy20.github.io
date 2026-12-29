import { msg } from '../i18n/common.js'
import React, { useState } from 'react'
import Badge from './Badge'
import Button from './Button'

const ComponentTest = () => {
  const [count, setCount] = useState(0)
  const [isLoading, setIsLoading] = useState(false)

  const handleButtonClick = () => {
    setIsLoading(true)
    setTimeout(() => {
      setCount(prev => prev + 1)
      setIsLoading(false)
    }, 1000)
  }

  return (
    <div style={{
      padding: '2rem',
      background: 'var(--bg-light)',
      borderRadius: '12px',
      margin: '2rem',
      border: '1px solid var(--border-color)'
    }}>
      <h2 style={{
        fontSize: '1.5rem',
        fontWeight: 'bold',
        marginBottom: '1.5rem',
        color: 'var(--text-color)'
      }}>
        {msg('integrationTest')}
      </h2>

      {/* Badge 测试区域 */}
      <div style={{ marginBottom: '2rem' }}>
        <h3 style={{
          fontSize: '1.1rem',
          fontWeight: '600',
          marginBottom: '1rem',
          color: 'var(--text-color)'
        }}>
          {msg('badgeTest')}
        </h3>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '1rem' }}>
          <Badge variant="default">Default</Badge>
          <Badge variant="secondary">Secondary</Badge>
          <Badge variant="destructive">Destructive</Badge>
          <Badge variant="outline">Outline</Badge>
          <Badge variant="success">Success</Badge>
          <Badge variant="warning">Warning</Badge>
          <Badge variant="info">Info</Badge>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center' }}>
          <Badge variant="default" className="badge-number">42</Badge>
          <Badge variant="success" className="badge-with-icon">
            ✓ {msg('completed')}
          </Badge>
          <Badge variant="warning" className="badge-with-icon">
            ⚠ {msg('warning')}
          </Badge>
          <Badge variant="info" className="badge-with-icon">
            ℹ {msg('info')}
          </Badge>
        </div>
      </div>

      {/* Button 测试区域 */}
      <div style={{ marginBottom: '2rem' }}>
        <h3 style={{
          fontSize: '1.1rem',
          fontWeight: '600',
          marginBottom: '1rem',
          color: 'var(--text-color)'
        }}>
          {msg('buttonTest')}
        </h3>
        <div className="button-group" style={{ marginBottom: '1rem' }}>
          <Button variant="default" onClick={handleButtonClick} disabled={isLoading}>
            {isLoading ? msg('loading') : msg('clicks', { count })}
          </Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="destructive">Destructive</Button>
          <Button variant="outline">Outline</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="link">Link</Button>
        </div>
        <div className="button-group" style={{ marginBottom: '1rem' }}>
          <Button variant="success">Success</Button>
          <Button variant="warning">Warning</Button>
          <Button variant="info">Info</Button>
          <Button variant="github">GitHub</Button>
          <Button variant="contact">Contact</Button>
        </div>
        <div className="button-group" style={{ marginBottom: '1rem' }}>
          <Button size="sm">Small</Button>
          <Button size="default">Default</Button>
          <Button size="lg">Large</Button>
          <Button size="xl">Extra Large</Button>
          <Button size="icon">🚀</Button>
        </div>
        <div className="button-group">
          <Button variant="default" className="shine">Shine Effect</Button>
          <Button variant="success" className="pulse">Pulse Effect</Button>
          <Button variant="info" className="float">Float Effect</Button>
        </div>
      </div>

      {/* 组合测试 */}
      <div>
        <h3 style={{
          fontSize: '1.1rem',
          fontWeight: '600',
          marginBottom: '1rem',
          color: 'var(--text-color)'
        }}>
          {msg('combinedTest')}
        </h3>
        <div style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '1rem',
          alignItems: 'center'
        }}>
          <Button variant="default">
            <Badge variant="secondary" style={{ marginRight: '0.5rem' }}>3</Badge>
            {msg('notice')}
          </Button>
          <Button variant="success">
            <Badge variant="default" style={{ marginRight: '0.5rem' }}>{msg('newItem')}</Badge>
            {msg('publish')}
          </Button>
          <Button variant="outline">
            <Badge variant="warning" style={{ marginRight: '0.5rem' }}>!</Badge>
            {msg('warning')}
          </Button>
        </div>
      </div>

      {/* 状态信息 */}
      <div style={{
        marginTop: '2rem',
        padding: '1rem',
        background: 'var(--bg-color)',
        borderRadius: '8px',
        border: '1px solid var(--border-color)'
      }}>
        <h4 style={{
          fontSize: '1rem',
          fontWeight: '600',
          marginBottom: '0.5rem',
          color: 'var(--text-color)'
        }}>
          {msg('testStatus')}
        </h4>
        <p style={{ fontSize: '0.9rem', color: 'var(--text-light)', margin: 0 }}>
          {msg('clicks', { count })} | {msg('loadingState')}: {isLoading ? msg('yes') : msg('no')}
        </p>
        <p style={{ fontSize: '0.8rem', color: 'var(--text-light)', margin: '4px 0 0 0' }}>
          {msg('styleCheck')}
        </p>
      </div>
    </div>
  )
}

export default ComponentTest