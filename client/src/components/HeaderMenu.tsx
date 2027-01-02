import { t } from '../i18n'
import { FEEDBACK_ID, LINKS, toggleLink, useHiddenLinks } from '../project-links'
import { socialIcon } from '../socialIcons'
import { Icon } from './Icon'
import { SharedLayoutBg } from './SharedLayoutBg'
import { SubMenu } from './SubMenu'
import { Toggle } from './Toggle'

export function HeaderMenu() {
  const hidden = useHiddenLinks()
  return (
    <SubMenu id="header-menu" icon="panel-top" label={t('header_buttons')} value={null} fullHeight={174} className="w-56">
      <SharedLayoutBg>
        {LINKS.map(({ id, name, url }) => (
          <div key={id}>
            <button type="button" role="switch" aria-checked={!hidden.includes(id)} onClick={() => toggleLink(id)} className="flex h-10 w-full items-center gap-3 rounded-lg px-2.5 text-left text-sm font-medium">
              <svg viewBox="0 0 24 24" aria-hidden="true" className="size-[18px] text-muted" dangerouslySetInnerHTML={{ __html: socialIcon(url)! }} />
              <span className="flex-1">{name}</span>
              <Toggle isOn={!hidden.includes(id)} />
            </button>
          </div>
        ))}
        <div key={FEEDBACK_ID}>
          <button type="button" role="switch" aria-checked={!hidden.includes(FEEDBACK_ID)} onClick={() => toggleLink(FEEDBACK_ID)} className="flex h-10 w-full items-center gap-3 rounded-lg px-2.5 text-left text-sm font-medium">
            <Icon name="bug" className="size-[18px] text-muted" />
            <span className="flex-1">{t('feedback_short')}</span>
            <Toggle isOn={!hidden.includes(FEEDBACK_ID)} />
          </button>
        </div>
      </SharedLayoutBg>
    </SubMenu>
  )
}
