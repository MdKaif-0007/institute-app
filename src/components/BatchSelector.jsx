import React from 'react';
import { Pressable, ScrollView, Text } from 'react-native';

export function BatchSelector({
  batches = [],
  selectedBatchId,
  onSelect,
  includeAll = true,
}) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ paddingVertical: 4, gap: 8 }}
    >
      {includeAll ? (
        <Pressable
          onPress={() => onSelect('all')}
          accessibilityRole="button"
          accessibilityState={{ selected: selectedBatchId === 'all' }}
          className={`min-h-[40px] justify-center rounded-full border-2 px-4 py-1.5 ${
            selectedBatchId === 'all'
              ? 'border-secondaryPressed border-b-4 bg-secondary'
              : 'border-border border-b-2 bg-white'
          }`}
        >
          <Text
            className={`text-[13px] font-extrabold ${
              selectedBatchId === 'all' ? 'text-white' : 'text-textSecondary'
            }`}
          >
            All Batches
          </Text>
        </Pressable>
      ) : null}

      {batches.map((batch) => {
        const active = selectedBatchId === batch.id;
        return (
          <Pressable
            key={batch.id}
            onPress={() => onSelect(batch.id)}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            className={`min-h-[40px] justify-center rounded-full border-2 px-4 py-1.5 ${
              active
                ? 'border-secondaryPressed border-b-4 bg-secondary'
                : 'border-border border-b-2 bg-white'
            }`}
          >
            <Text
              className={`text-[13px] font-extrabold ${
                active ? 'text-white' : 'text-textSecondary'
              }`}
            >
              {batch.name}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
