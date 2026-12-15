import React from 'react';
import type { SettingsGroupDescriptor } from './SettingsTypes';

interface SettingsGroupListProps {
  groups: SettingsGroupDescriptor[];
}

export const SettingsGroupList: React.FC<SettingsGroupListProps> = ({ groups }) => {
  return (
    <>
      {groups.map((group) => {
        const cardClass = `calm-settings-card ${group.highlight ? 'calm-settings-card-highlight' : ''}`.trim();
        const rowsContent = group.rows.map((row) => (
          <div
            key={row.id}
            className={`calm-setting-row ${row.stacked ? 'stacked' : ''} ${row.disabled ? 'is-disabled' : ''}`.trim()}
          >
            {row.content}
          </div>
        ));

        return (
          <React.Fragment key={group.id}>
            {group.headerExtra ? (
              <div className="calm-settings-group-header">
                <h2 className="calm-settings-group-title">{group.title}</h2>
                {group.headerExtra}
              </div>
            ) : (
              <h2 className="calm-settings-group-title">{group.title}</h2>
            )}

            {group.onSubmit ? (
              <form onSubmit={group.onSubmit} className={cardClass}>
                {rowsContent}
              </form>
            ) : (
              <div className={cardClass}>{rowsContent}</div>
            )}
          </React.Fragment>
        );
      })}
    </>
  );
};
