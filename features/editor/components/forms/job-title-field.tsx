"use client";

import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxCollection,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxGroup,
  ComboboxItem,
  ComboboxLabel,
  ComboboxList,
  ComboboxValue,
  useComboboxAnchor,
} from "@/components/ui/combobox";
import { PlusIcon } from "lucide-react";
import { Fragment, useMemo, useState } from "react";
import {
  cleanJobTitle,
  highlightJobTitle,
  isSameJobTitle,
  suggestJobTitles,
} from "../../helpers/job-title-suggestions";

/** Marks the "Add …" item; the rest of the value is the typed title. */
const ADD_PREFIX = "__add__:";

type ListGroup = { key: string; label: string | null; items: string[] };

type JobTitleFieldProps = {
  value: string[];
  onChange: (value: string[]) => void;
  /** Positions from the experience section, offered as suggestions. */
  experienceTitles: string[];
  /** Set by FormControl so the label and messages point at the input. */
  id?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: boolean;
};

const titleFromItem = (item: string) =>
  item.startsWith(ADD_PREFIX) ? item.slice(ADD_PREFIX.length) : item;

export function JobTitleField({
  value,
  onChange,
  experienceTitles,
  ...inputProps
}: JobTitleFieldProps) {
  const anchor = useComboboxAnchor();
  const [query, setQuery] = useState("");

  const suggestions = useMemo(
    () => suggestJobTitles({ query, selected: value, experienceTitles }),
    [query, value, experienceTitles],
  );

  const typed = cleanJobTitle(query);
  const groups: ListGroup[] = suggestions.canAdd
    ? [...suggestions.groups, { key: "add", label: null, items: [ADD_PREFIX + typed] }]
    : suggestions.groups;

  const handleValueChange = (next: string[], details: { reason?: string }) => {
    // Base UI clears every chip when Escape is pressed with the list closed.
    // People press Escape to dismiss the list, so keep the titles.
    if (details.reason === "escape-key") return;
    const titles: string[] = [];
    for (const item of next) {
      const title = cleanJobTitle(titleFromItem(item));
      if (title && !titles.some((kept) => isSameJobTitle(kept, title))) titles.push(title);
    }
    onChange(titles);
  };

  return (
    <Combobox
      multiple
      autoHighlight
      value={value}
      onValueChange={handleValueChange}
      items={groups}
      filteredItems={groups}
      onInputValueChange={setQuery}
      itemToStringLabel={titleFromItem}
    >
      <ComboboxChips ref={anchor} className="w-full">
        <ComboboxValue>
          {(values: string[]) => (
            <Fragment>
              {values.map((title) => (
                <ComboboxChip key={title}>{title}</ComboboxChip>
              ))}
              <ComboboxChipsInput
                {...inputProps}
                placeholder={values.length === 0 ? "e.g. Data Analyst" : undefined}
              />
            </Fragment>
          )}
        </ComboboxValue>
      </ComboboxChips>
      <ComboboxContent anchor={anchor}>
        <ComboboxEmpty>
          {suggestions.alreadyAdded
            ? "That title is already on your resume."
            : "Type a role, like Data Analyst. Titles from your experience show here too."}
        </ComboboxEmpty>
        <ComboboxList>
          {(group: ListGroup) => (
            <ComboboxGroup key={group.key} items={group.items}>
              {group.label && <ComboboxLabel>{group.label}</ComboboxLabel>}
              <ComboboxCollection>
                {(item: string) =>
                  item.startsWith(ADD_PREFIX) ? (
                    <ComboboxItem key={item} value={item}>
                      <PlusIcon aria-hidden="true" className="text-muted-foreground" />
                      <span>
                        Add “<span className="font-medium">{typed}</span>”
                      </span>
                    </ComboboxItem>
                  ) : (
                    <ComboboxItem key={item} value={item}>
                      <span>
                        {highlightJobTitle(item, query).map((part, i) =>
                          part.match ? (
                            <span key={i} className="font-semibold">
                              {part.text}
                            </span>
                          ) : (
                            <Fragment key={i}>{part.text}</Fragment>
                          ),
                        )}
                      </span>
                    </ComboboxItem>
                  )
                }
              </ComboboxCollection>
            </ComboboxGroup>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
}
